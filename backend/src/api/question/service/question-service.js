import crypto from "crypto";
import { safeExecute } from "../../../../db/config.js";
import { BadRequestError, NotFoundError } from "../../../utils/errors/index.js";
import {
  findSimilarQuestionsByQuestionId,
  findSimilarQuestionsByText,
  generateQuestionEmbedding,
  getVectorConfig,
  normalizeQuestionText,
  reEmbedFailedQuestions,
  storeQuestionVector,
} from "./vector.service.js";

const MAX_QUESTIONS = 100;
const MAX_ANSWERS = 100;

const generateQuestionHash = () => crypto.randomBytes(8).toString("hex");

/* ----------------------------- Shared helpers ----------------------------- */

const QUESTION_SELECT = `
  SELECT
    q.question_id AS id,
    q.question_hash AS questionHash,
    q.title,
    q.content,
    q.created_at AS createdAt,
    q.updated_at AS updatedAt,
    u.user_id AS userId,
    u.first_name AS firstName,
    u.last_name AS lastName,
    COUNT(DISTINCT a.answer_id) AS answerCount
  FROM questions q
  JOIN users u ON u.user_id = q.user_id
  LEFT JOIN answers a ON a.question_id = q.question_id
`;

const mapQuestion = (row) => ({
  id: row.id,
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
});

const mapAnswer = (row) => ({
  id: row.id,
  content: row.content,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  author: {
    id: row.userId,
    firstName: row.firstName,
    lastName: row.lastName,
  },
});

const resolveThreshold = (threshold) =>
  threshold !== undefined ? threshold : getVectorConfig().recommendThreshold;

const buildQuestionFilters = ({ search, mine, userId }) => {
  const conditions = [];
  const params = [];

  if (search) {
    const searchTerm = `%${search}%`;
    conditions.push("(q.title LIKE ? OR q.content LIKE ?)");
    params.push(searchTerm, searchTerm);
  }

  if (mine && userId) {
    conditions.push("q.user_id = ?");
    params.push(userId);
  }

  return {
    whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
};

/* --------------------------------- Create --------------------------------- */

// Creates a new question and stores its vector embedding for semantic search.
export const createQuestionWithVectorService = async ({
  userId,
  title,
  content,
}) => {
  let questionHash;
  let questionResult;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    questionHash = generateQuestionHash();

    try {
      questionResult = await safeExecute(
        "INSERT INTO questions (question_hash, user_id, title, content) VALUES (?, ?, ?, ?)",
        [questionHash, userId, title, content],
      );
      break;
    } catch (error) {
      const isHashCollision =
        error?.code === "ER_DUP_ENTRY" &&
        /for key ['`]?([^'`]+\.)?question_hash['`]?/i.test(
          error.sqlMessage || "",
        );
      if (isHashCollision && attempt < 2) {
        continue;
      }

      // Foreign key violation: the user does not exist
      if (error?.code === "ER_NO_REFERENCED_ROW_2") {
        throw new BadRequestError("User does not exist.");
      }
      throw error;
    }
  }

  const question = {
    id: questionResult.insertId,
    questionHash,
    title,
    content,
    userId,
  };

  // Normalize title + content together so the embedding captures full meaning
  const sourceText = normalizeQuestionText({ title, content });

  try {
    // taskType defaults to RETRIEVAL_DOCUMENT, which is correct for indexed content
    const { embedding } = await generateQuestionEmbedding(sourceText);

    await storeQuestionVector({
      questionId: question.id,
      sourceText,
      embedding,
      status: "ready",
    });
  } catch (error) {
    console.error("=== FAILED TO STORE VECTOR FOR QUESTION ===");
    console.error("Question ID:", question.id);
    console.error("Operation: question creation");
    console.error("Error:", error);
    console.error("==========================================");

    // Record the failure so it can be retried later (see backfill service)
    await storeQuestionVector({
      questionId: question.id,
      sourceText,
      embedding: [],
      status: "failed",
    }).catch((e) => console.error("Failed to save failed status", e));
  }

  return { question };
};

/* ---------------------------------- Read ---------------------------------- */

export const getQuestionsService = async (filters) => {
  const sortOrder = "DESC";
  const { whereClause, params } = buildQuestionFilters(filters);

  const rows = await safeExecute(
    `${QUESTION_SELECT}
     ${whereClause}
     GROUP BY q.question_id, u.user_id
     ORDER BY q.created_at ${sortOrder}
     LIMIT ${MAX_QUESTIONS}`,
    params,
  );

  return {
    data: rows.map(mapQuestion),
    meta: {
      limit: MAX_QUESTIONS,
      total: rows.length,
      sortBy: "newest",
      sortOrder,
    },
  };
};

export const getSingleQuestionService = async ({
  questionHash,
  includeAnswers = true,
}) => {
  const questionRows = await safeExecute(
    `${QUESTION_SELECT}
     WHERE q.question_hash = ?
     GROUP BY q.question_id, u.user_id`,
    [questionHash],
  );

  if (questionRows.length === 0) {
    throw new NotFoundError("Question not found");
  }

  if (!includeAnswers) {
    return { question: questionRows[0] };
  }

  const answers = await safeExecute(
    `SELECT
       a.answer_id AS id,
       a.content,
       a.created_at AS createdAt,
       a.updated_at AS updatedAt,
       au.user_id AS userId,
       au.first_name AS firstName,
       au.last_name AS lastName
     FROM answers a
     JOIN users au ON au.user_id = a.user_id
     WHERE a.question_id = ?
     ORDER BY a.created_at DESC
     LIMIT ${MAX_ANSWERS}`,
    [questionRows[0].id],
  );

  return {
    question: mapQuestion(questionRows[0]),
    answers: answers.map(mapAnswer),
    answersMeta: {
      limit: MAX_ANSWERS,
      total: answers.length,
    },
  };
};

/* ----------------------------- Semantic search ---------------------------- */

/**
 * Performs semantic search on questions using vector similarity.
 * @param {Object} params
 * @param {string} params.query - The search query text
 * @param {number} [params.k=5] - Maximum number of similar questions to return
 * @param {number} [params.threshold] - Similarity threshold (config default if omitted)
 */
export const searchQuestionsSemanticService = async ({
  query,
  k = 5,
  threshold,
}) => {
  const searchThreshold = resolveThreshold(threshold);
  const result = await findSimilarQuestionsByText({
    sourceText: normalizeQuestionText({ title: query }),
    threshold: searchThreshold,
    k,
  });

  return {
    data: result.similarQuestions,
    meta: {
      query,
      k,
      threshold: searchThreshold,
      total: result.similarQuestions.length,
    },
  };
};

export const getSimilarQuestionsService = async ({
  questionHash,
  k = 5,
  threshold,
}) => {
  const questionRows = await safeExecute(
    "SELECT question_id AS id FROM questions WHERE question_hash = ? LIMIT 1",
    [questionHash],
  );

  if (questionRows.length === 0) {
    throw new NotFoundError("Question not found");
  }

  const searchThreshold = resolveThreshold(threshold);
  const similarQuestions = await findSimilarQuestionsByQuestionId({
    questionId: questionRows[0].id,
    threshold: searchThreshold,
    k,
  });

  return {
    data: similarQuestions,
    meta: {
      questionHash,
      k,
      threshold: searchThreshold,
      total: similarQuestions.length,
    },
  };
};

export const backfillFailedEmbeddingsService = () => reEmbedFailedQuestions();