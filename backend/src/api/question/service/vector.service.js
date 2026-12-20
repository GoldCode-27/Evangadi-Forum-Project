import { GoogleGenAI } from "@google/genai";
import { safeExecute } from "../../../../db/config.js";
import { ServiceUnavailableError } from "../../../utils/errors/index.js";

/* --------------------------------- Config --------------------------------- */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_EMBEDDING_MODEL =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;

const RECOMMEND_THRESHOLD = Number(process.env.RECOMMEND_THRESHOLD) || 0.75;
const RECOMMEND_K = Number(process.env.RECOMMEND_K) || 5;
const MAX_K = 20;

if (!GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY environment variable is required");
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

/**
 * Expose the current vector search config (from env or defaults).
 * @returns {{ recommendThreshold: number, recommendK: number }}
 */
export function getVectorConfig() {
  return {
    recommendThreshold: RECOMMEND_THRESHOLD,
    recommendK: RECOMMEND_K,
  };
}

/* ------------------------------ Text helpers ------------------------------ */

/** Collapse consecutive whitespace into a single space and trim the ends. */
function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Normalize question text to lowercase NFKC for consistent embedding input.
 * Combines title and optional content so the embedding captures full meaning.
 * @example ({ title: "Sort arrays?", content: "Using JS" }) → "sort arrays? using js"
 * @param {Object} params
 * @param {string} params.title
 * @param {string} [params.content]
 * @returns {string}
 */
export function normalizeQuestionText({ title, content }) {
  const titlePart = `${title || ""}`.normalize("NFKC").toLowerCase();
  const contentPart = `${content || ""}`.normalize("NFKC").toLowerCase();
  return normalizeWhitespace(
    contentPart ? `${titlePart} ${contentPart}` : titlePart,
  );
}

/* ---------------------------- Embedding helpers --------------------------- */

const isValidEmbedding = (embedding) =>
  Array.isArray(embedding) &&
  embedding.length > 0 &&
  embedding.every(Number.isFinite);

/** Assert that `embedding` is a non-empty array of finite numbers. */
function validateEmbedding(embedding) {
  if (!Array.isArray(embedding)) {
    throw new Error("Embedding must be an array.");
  }
  if (embedding.length === 0) {
    throw new Error("Embedding cannot be empty.");
  }
  if (!embedding.every(Number.isFinite)) {
    throw new Error("Embedding must contain only valid numbers.");
  }
}

/** MySQL may hand back the JSON column as a string or an already-parsed array. */
const parseEmbedding = (raw) => (typeof raw === "string" ? JSON.parse(raw) : raw);

/**
 * Cosine similarity between two equal-length vectors.
 * Formula: cos(θ) = (A · B) / (‖A‖ × ‖B‖)
 *
 * @param {number[]} vectorA
 * @param {number[]} vectorB
 * @returns {number} Score in [-1, 1] (typically [0, 1] for embeddings).
 * @throws {Error} If vectors differ in length.
 */
export function calculateCosineSimilarity(vectorA, vectorB) {
  if (vectorA.length !== vectorB.length) {
    throw new Error(
      `Vectors must have the same length. Got ${vectorA.length} and ${vectorB.length}.`,
    );
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    magnitudeA += vectorA[i] * vectorA[i];
    magnitudeB += vectorB[i] * vectorB[i];
  }

  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);

  if (magnitudeA === 0 || magnitudeB === 0) return 0;

  return dotProduct / (magnitudeA * magnitudeB);
}

/* ----------------------------- Gemini embedding --------------------------- */

/**
 * Generate a vector embedding for `sourceText` using the Gemini API.
 *
 * @param {string} sourceText - Text to embed.
 * @param {Object} [options]
 * @param {string} [options.taskType='RETRIEVAL_DOCUMENT'] - Use 'RETRIEVAL_QUERY' for search queries.
 * @returns {Promise<{ embedding: number[] }>} 768-dimensional embedding vector.
 * @throws {Error} If the Gemini response is missing or invalid.
 */
export async function generateQuestionEmbedding(sourceText, options = {}) {
  const { taskType = "RETRIEVAL_DOCUMENT" } = options;

  try {
    const response = await ai.models.embedContent({
      model: GEMINI_EMBEDDING_MODEL,
      contents: sourceText,
      config: { taskType, outputDimensionality: EMBEDDING_DIMENSIONS },
    });

    // Guard before accessing nested value to avoid a TypeError on bad responses
    const values = response?.embeddings?.[0]?.values;

    if (!Array.isArray(values) || values.length === 0) {
      throw new Error("Gemini embedding response does not contain values.");
    }

    return { embedding: values };
  } catch (error) {
    console.error("[generateQuestionEmbedding error]:", error);
    throw error;
  }
}

/* ------------------------------ Vector storage ---------------------------- */

/** Insert or update an embedding vector in `question_vectors`. */
export async function storeQuestionVector({
  questionId,
  sourceText,
  embedding = [],
  status = "ready",
}) {
  // A missing or empty embedding is a failure regardless of the status passed in
  const resolvedStatus =
    status === "failed" || !embedding || embedding.length === 0
      ? "failed"
      : status;

  // Only validate when we expect a usable embedding
  if (resolvedStatus === "ready") {
    validateEmbedding(embedding);
  }

  const embeddingJson = JSON.stringify(
    resolvedStatus === "failed" ? [] : embedding,
  );

  const sql = `
    INSERT INTO question_vectors (question_id, source_text, embedding, status)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      source_text = VALUES(source_text),
      embedding   = VALUES(embedding),
      status      = VALUES(status),
      updated_at  = CURRENT_TIMESTAMP
  `;

  try {
    await safeExecute(sql, [questionId, sourceText, embeddingJson, resolvedStatus]);
  } catch (error) {
    console.error("=== MYSQL UPSERT ERROR ===");
    console.error("Operation: storeQuestionVector");
    console.error("Question ID:", questionId);
    console.error("Embedding length:", embedding?.length ?? 0);
    console.error("Status:", resolvedStatus);
    console.error("Error:", error);
    throw error;
  }
}

/**
 * Fetch all 'ready' embeddings, newest first (highest question_id first).
 * Rows with invalid JSON are skipped with a warning.
 *
 * @returns {Promise<Array<{ questionId: number, embedding: number[] }>>}
 */
export async function retrieveReadyEmbeddings() {
  const sql = `
    SELECT question_id, embedding
    FROM question_vectors
    WHERE status = ?
    ORDER BY question_id DESC
  `;

  try {
    const rows = await safeExecute(sql, ["ready"]);
    const embeddings = [];

    for (const row of rows) {
      try {
        embeddings.push({
          questionId: row.question_id,
          embedding: parseEmbedding(row.embedding),
        });
      } catch (parseError) {
        console.warn(
          `Skipping question ${row.question_id}: failed to parse embedding JSON`,
          parseError,
        );
      }
    }

    return embeddings;
  } catch (error) {
    console.error("=== MYSQL RETRIEVE EMBEDDINGS ERROR ===");
    console.error("Operation: retrieveReadyEmbeddings");
    console.error("Error:", error);
    throw error;
  }
}

/* ------------------------ Similarity search helpers ----------------------- */

/** Clamp k and fall back to config defaults (a plain `||` would mishandle 0). */
const resolveSearchParams = ({ k, threshold }) => ({
  k: k > 0 ? Math.min(k, MAX_K) : RECOMMEND_K,
  threshold:
    threshold >= 0 && threshold <= 1 ? threshold : RECOMMEND_THRESHOLD,
});

/**
 * Score stored embeddings against `queryEmbedding` and return the top `k`
 * at or above `threshold`: best score first, newest question as tiebreaker.
 */
function rankBySimilarity({
  queryEmbedding,
  storedEmbeddings,
  threshold,
  k,
  excludeQuestionId,
}) {
  const scored = [];

  for (const stored of storedEmbeddings) {
    if (
      excludeQuestionId !== undefined &&
      String(stored.questionId) === String(excludeQuestionId)
    ) {
      continue;
    }

    try {
      const score = calculateCosineSimilarity(queryEmbedding, stored.embedding);
      if (score >= threshold) {
        scored.push({ questionId: stored.questionId, score });
      }
    } catch (err) {
      console.warn(
        `Skipping question ${stored.questionId}: similarity failed ` +
          `(query dim: ${queryEmbedding.length}, stored dim: ${stored.embedding?.length ?? "unknown"}): ` +
          err.message,
      );
    }
  }

  scored.sort((a, b) => b.score - a.score || b.questionId - a.questionId);
  return scored.slice(0, k);
}

/** Build a map of String(questionId) → question object for the given IDs. */
async function fetchQuestionDetails(questionIds) {
  const placeholders = questionIds.map(() => "?").join(",");

  const sql = `
    SELECT
      q.question_id   AS questionId,
      q.question_hash AS questionHash,
      q.title,
      q.content,
      q.created_at    AS createdAt,
      q.updated_at    AS updatedAt,
      u.user_id       AS userId,
      u.first_name    AS firstName,
      u.last_name     AS lastName,
      COUNT(DISTINCT a.answer_id) AS answerCount
    FROM questions q
    JOIN users u ON u.user_id = q.user_id
    LEFT JOIN answers a ON a.question_id = q.question_id
    WHERE q.question_id IN (${placeholders})
    GROUP BY q.question_id, u.user_id
    ORDER BY q.question_id DESC
  `;

  const rows = await safeExecute(sql, questionIds);

  const map = {};
  for (const row of rows) {
    map[String(row.questionId)] = {
      id: row.questionId,
      questionHash: row.questionHash,
      title: row.title,
      content: row.content,
      answerCount: row.answerCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      author: {
        id: row.userId,
        firstName: row.firstName,
        lastName: row.lastName,
      },
    };
  }
  return map;
}

/** Attach question details to ranked results, preserving score order. */
async function attachQuestionDetails(topResults, operation) {
  if (topResults.length === 0) return [];

  const ids = topResults.map((r) => r.questionId);
  let questionMap;

  try {
    questionMap = await fetchQuestionDetails(ids);
  } catch (error) {
    console.error("=== DATABASE ERROR FETCHING QUESTION DETAILS ===");
    console.error("Operation:", operation);
    console.error("Question IDs:", ids);
    console.error("Error:", error);
    throw error;
  }

  return topResults
    .filter((r) => questionMap[String(r.questionId)])
    .map((r) => ({
      score: Number(r.score.toFixed(6)),
      ...questionMap[String(r.questionId)],
    }));
}

/* ---------------------------- Public search API --------------------------- */

/**
 * Semantic search: embed `sourceText` as a query, score all stored vectors,
 * and return the top-k questions above `threshold`.
 *
 * @param {Object} params
 * @param {string} params.sourceText
 * @param {number} [params.threshold]
 * @param {number} [params.k]
 * @returns {Promise<{ embedding: number[], similarQuestions: Object[] }>}
 */
export async function findSimilarQuestionsByText({ sourceText, threshold, k }) {
  const params = resolveSearchParams({ k, threshold });

  let embeddingResult;
  try {
    embeddingResult = await generateQuestionEmbedding(sourceText, {
      taskType: "RETRIEVAL_QUERY",
    });
  } catch (error) {
    console.error("=== GEMINI API ERROR DURING SEARCH ===");
    console.error("Search text:", sourceText);
    throw new ServiceUnavailableError(
      "Failed to generate embedding for search query. Please try again later.",
    );
  }

  const storedEmbeddings = await retrieveReadyEmbeddings();

  const topResults = rankBySimilarity({
    queryEmbedding: embeddingResult.embedding,
    storedEmbeddings,
    ...params,
  });

  const similarQuestions = await attachQuestionDetails(
    topResults,
    "findSimilarQuestionsByText",
  );

  return { ...embeddingResult, similarQuestions };
}

/**
 * Recommendation: find questions similar to an existing one using its stored
 * embedding. The source question itself is excluded from results.
 *
 * @param {Object} params
 * @param {number|string} params.questionId - Source question's ID.
 * @param {number} [params.threshold]
 * @param {number} [params.k]
 * @returns {Promise<Object[]>}
 */
export async function findSimilarQuestionsByQuestionId({
  questionId,
  threshold,
  k,
}) {
  const params = resolveSearchParams({ k, threshold });

  const rows = await safeExecute(
    "SELECT embedding, status FROM question_vectors WHERE question_id = ?",
    [questionId],
  );

  if (rows.length === 0 || rows[0].status !== "ready") return [];

  let sourceEmbedding;
  try {
    sourceEmbedding = parseEmbedding(rows[0].embedding);
  } catch (parseError) {
    console.warn(
      `Failed to parse embedding for question ${questionId}:`,
      parseError,
    );
    return [];
  }

  if (!isValidEmbedding(sourceEmbedding)) {
    console.warn(`Source question ${questionId} has an invalid embedding.`);
    return [];
  }

  const storedEmbeddings = await retrieveReadyEmbeddings();

  const topResults = rankBySimilarity({
    queryEmbedding: sourceEmbedding,
    storedEmbeddings,
    excludeQuestionId: questionId,
    ...params,
  });

  return attachQuestionDetails(topResults, "findSimilarQuestionsByQuestionId");
}

/* -------------------------------- Backfill -------------------------------- */

/**
 * Re-generate embeddings for every question that has no 'ready' vector.
 * Covers questions with status != 'ready' and questions with no row at all.
 *
 * @returns {Promise<{ total: number, succeeded: number, failed: number }>}
 */
export async function reEmbedFailedQuestions() {
  const rows = await safeExecute(
    `SELECT q.question_id, q.title, q.content
     FROM questions q
     LEFT JOIN question_vectors qv ON qv.question_id = q.question_id
     WHERE qv.question_id IS NULL OR qv.status != 'ready'
     ORDER BY q.question_id ASC`,
    [],
  );

  const results = { total: rows.length, succeeded: 0, failed: 0 };

  for (const row of rows) {
    const sourceText = normalizeQuestionText({
      title: row.title,
      content: row.content,
    });

    try {
      const { embedding } = await generateQuestionEmbedding(sourceText);
      await storeQuestionVector({
        questionId: row.question_id,
        sourceText,
        embedding,
        status: "ready",
      });
      results.succeeded++;
    } catch (err) {
      console.error(
        `[reEmbedFailedQuestions] question ${row.question_id} failed:`,
        err.message,
      );
      results.failed++;
    }
  }

  return results;
}