import { GoogleGenAI } from "@google/genai";
import { safeExecute } from "../../../../db/config.js";

const GEMINI_EMBEDDING_MODEL =
	process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
	throw new Error("GEMINI_API_KEY environment variable is required");
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

/**
 * Collapse consecutive whitespace into a single space and trim ends.
 */
// to get clean embedding
//single white space convert
function normalizeWhitespace(value) {
	return value.replace(/\s+/g, " ").trim();
}

// Normalize question text to lowercase NFKC for consistent embedding input.
export function normalizeQuestionText({ title, content }) {
	const titlePart = `${title || ""}`.normalize("NFKC").toLowerCase();
	const contentPart = `${content || ""}`.normalize("NFKC").toLowerCase();
	return normalizeWhitespace(contentPart ? `${titlePart} ${contentPart}` : titlePart);
}

/**
 * Assert that `embedding` is a non-empty array of finite numbers.
 */
function validateEmbedding(embedding) {
	if (!Array.isArray(embedding)) {
		throw new Error("Embedding must be an array.");
	}
	if (embedding.length === 0) {
		throw new Error("Embedding cannot be empty.");
	}
	// FIX: was `.every(invalid)` — should throw when ANY value is invalid
	if (!embedding.every((v) => typeof v === "number" && !isNaN(v))) {
		throw new Error("Embedding must contain only valid numbers.");
	}
}

// Generate a vector embedding for `sourceText` using the Gemini API.
export async function generateQuestionEmbedding(sourceText, options = {}) {
	const { taskType = "RETRIEVAL_DOCUMENT" } = options;

	try {
		const response = await ai.models.embedContent({
			model: GEMINI_EMBEDDING_MODEL,
			contents: sourceText,
			config: {
				taskType,
				outputDimensionality: 768,
			},
		});

		// Guard before accessing nested value — prevents TypeError on bad responses
		const values = response?.embeddings?.[0]?.values;

		if (!Array.isArray(values) || values.length === 0) {
			throw new Error("Gemini embedding response does not contain values.");
		}

		return { embedding: values };
	} catch (error) {
		console.error("[generateQuestionEmbedding error]:", error);
		console.error("***************************");
		throw error;
	}
}


// insert an embedding vector into `question_vectors`.
export async function storeQuestionVector({
	questionId,
	sourceText,
	embedding = [],
	status = "ready",
}) {
	// Treat missing / empty embedding as a failure regardless of what status says
	const resolvedStatus =
		status === "failed" || !embedding || embedding.length === 0
			? "failed"
			: status;

	// Only validate when we actually expect a usable embedding
	if (resolvedStatus === "ready") {
		validateEmbedding(embedding);
	}

	const embeddingJson = JSON.stringify(resolvedStatus === "failed" ? [] : embedding);

	// Single SQL path — no duplication
	const sql = `
		INSERT INTO question_vectors (question_id, source_text, embedding, status)
		VALUES (?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE
			source_text   = VALUES(source_text),
			embedding     = VALUES(embedding),
			status        = VALUES(status),
			updated_at    = CURRENT_TIMESTAMP
	`;

	try {
		await safeExecute(sql, [questionId, sourceText, embeddingJson, resolvedStatus]);
	} catch (error) {
		console.error("=== MYSQL UPSERT ERROR ===");
		console.error("Operation: storeQuestionVector");
		console.error("Question ID:", questionId);
		console.error("Embedding length:", embedding.length);
		console.error("Status:", resolvedStatus);
		console.error("Error:", error);
		console.error("***************************");
		throw error;
	}
}
