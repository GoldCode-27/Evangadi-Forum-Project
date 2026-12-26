import { GoogleGenAI } from '@google/genai';
import { safeExecute } from '../../../../db/config.js';
import {
  BadRequestError,
  NotFoundError,
  ServiceUnavailableError,
} from '../../../utils/errors/index.js';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const EMBEDDING_MODEL =
  process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
const EMBEDDING_DIMENSIONS = 768;
const DEFAULT_TOP_K = 5;
const MAX_TOP_K = 20;
const configuredThreshold = Number(
  process.env.RAG_SEARCH_THRESHOLD ?? process.env.RECOMMEND_THRESHOLD ?? 0.5,
);
const DEFAULT_THRESHOLD =
  Number.isFinite(configuredThreshold) &&
  configuredThreshold >= 0 &&
  configuredThreshold <= 1
    ? configuredThreshold
    : 0.5;
const EXCERPT_MAX_LENGTH = 300;

const gemini = GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: GEMINI_API_KEY })
  : null;

const parseEmbedding = (value, label) => {
  let embedding = value;

  if (typeof embedding === 'string') {
    try {
      embedding = JSON.parse(embedding);
    } catch (error) {
      throw new Error(`Stored embedding for ${label} is not valid JSON.`, {
        cause: error,
      });
    }
  }

  if (
    !Array.isArray(embedding) ||
    embedding.length === 0 ||
    !embedding.every((value) => Number.isFinite(value))
  ) {
    throw new Error(`Stored embedding for ${label} is invalid.`);
  }

  return embedding;
};

export const cosineSimilarity = (vecA, vecB) => {
  if (
    !Array.isArray(vecA) ||
    !Array.isArray(vecB) ||
    vecA.length === 0 ||
    vecA.length !== vecB.length ||
    !vecA.every(Number.isFinite) ||
    !vecB.every(Number.isFinite)
  ) {
    throw new Error('Cannot compare invalid or incompatible embeddings.');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let index = 0; index < vecA.length; index += 1) {
    dotProduct += vecA[index] * vecB[index];
    normA += vecA[index] * vecA[index];
    normB += vecB[index] * vecB[index];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

const createExcerpt = (content) => {
  const text = String(content ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= EXCERPT_MAX_LENGTH) return text;
  return `${text.slice(0, EXCERPT_MAX_LENGTH - 1).trimEnd()}…`;
};

export const searchInDocumentService = async (
  documentId,
  userId,
  query,
  k = DEFAULT_TOP_K,
  threshold = DEFAULT_THRESHOLD,
) => {
  const parsedDocumentId = Number(documentId);
  const parsedUserId = Number(userId);
  const parsedK = Number(k);
  const parsedThreshold = Number(threshold);
  const searchQuery = typeof query === 'string' ? query.trim() : '';

  if (!Number.isInteger(parsedDocumentId) || parsedDocumentId < 1) {
    throw new BadRequestError('Document ID must be a positive integer.');
  }
  if (!Number.isInteger(parsedUserId) || parsedUserId < 1) {
    throw new BadRequestError('A valid authenticated user is required.');
  }
  if (!searchQuery) {
    throw new BadRequestError('A non-empty search query is required.');
  }
  if (!Number.isInteger(parsedK) || parsedK < 1 || parsedK > MAX_TOP_K) {
    throw new BadRequestError(`k must be an integer between 1 and ${MAX_TOP_K}.`);
  }
  if (
    !Number.isFinite(parsedThreshold) ||
    parsedThreshold < 0 ||
    parsedThreshold > 1
  ) {
    throw new BadRequestError('Threshold must be between 0 and 1.');
  }

  const documents = await safeExecute(
    'SELECT document_id FROM documents WHERE document_id = ? AND user_id = ? AND status = ? LIMIT 1',
    [parsedDocumentId, parsedUserId, 'ready'],
  );
  if (documents.length === 0) {
    throw new NotFoundError('Ready document not found.');
  }

  if (!gemini) {
    throw new ServiceUnavailableError(
      'Document search is unavailable because Gemini is not configured.',
    );
  }

  let queryEmbedding;
  try {
    const response = await gemini.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: searchQuery,
      config: {
        taskType: 'RETRIEVAL_QUERY',
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });
    queryEmbedding = response?.embeddings?.[0]?.values;
  } catch (error) {
    console.error(
      '[searchInDocumentService] Gemini query embedding failed:',
      error,
    );
    throw new ServiceUnavailableError(
      'Unable to create a search embedding right now.',
    );
  }

  if (
    !Array.isArray(queryEmbedding) ||
    queryEmbedding.length === 0 ||
    !queryEmbedding.every(Number.isFinite)
  ) {
    throw new ServiceUnavailableError(
      'Gemini returned an invalid search embedding.',
    );
  }

  const chunks = await safeExecute(
    `SELECT
       c.chunk_id AS chunkId,
       c.chunk_index AS chunkIndex,
       c.content,
       c.page_start AS pageStart,
       c.page_end AS pageEnd,
       v.embedding
     FROM document_chunks c
     JOIN document_chunk_vectors v ON v.chunk_id = c.chunk_id
     WHERE c.document_id = ? AND v.status = ?`,
    [parsedDocumentId, 'ready'],
  );

  const results = chunks
    .map((chunk) => {
      const embedding = parseEmbedding(
        chunk.embedding,
        `document chunk ${chunk.chunkId}`,
      );
      const similarity = cosineSimilarity(queryEmbedding, embedding);
      return {
        chunkId: chunk.chunkId,
        chunkIndex: chunk.chunkIndex,
        score: Number(similarity.toFixed(4)),
        excerpt: createExcerpt(chunk.content),
        similarity,
      };
    })
    .filter((chunk) => chunk.similarity >= parsedThreshold)
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, parsedK)
    .map(({ chunkId, chunkIndex, score, excerpt }) => ({
      chunkId,
      chunkIndex,
      score,
      excerpt,
    }));

  return { query: searchQuery, results };
};