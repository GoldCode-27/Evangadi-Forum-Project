import { GoogleGenAI } from '@google/genai';
import { safeExecute } from "../../../../db/config.js";
import { NotFoundError } from "../../../utils/errors/index.js";

export const generateQuestionDraftCoachService = async ({
  title = '',
  content,
}) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const gemini = new GoogleGenAI({ apiKey });

  const prompt = `
You are an experienced programming forum coach.

Review the following programming question draft.

Title: ${title || 'No title provided'}

Content:
${content}

Evaluate the draft based on:
1. Clarity of the question.
2. Formatting and readability.
3. Completeness of technical information.
4. Whether code snippets and error messages are included when needed.

Return ONLY valid JSON using this structure:
{
  "feedback": "A short overall assessment of the draft",
  "suggestions": [
    "First actionable suggestion",
    "Second actionable suggestion",
    "Third actionable suggestion"
  ]
}

Make suggestions practical, specific, and helpful.
Do not answer the programming question itself.
`;

  const response = await gemini.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const result = JSON.parse(response.text);

  if (
    typeof result.feedback !== 'string' ||
    !Array.isArray(result.suggestions)
  ) {
    throw new Error('Invalid response format from Gemini');
  }

  return {
    feedback: result.feedback,
    suggestions: result.suggestions,
  };
};


export const assessAnswerAgainstQuestionService = async ({
  questionHash,
  answerText,
}) => {
  const sql = `
    SELECT title, content
    FROM questions
    WHERE question_hash = ?
  `;

  const questions = await safeExecute(sql, [questionHash]);

  if (questions.length === 0) {
    throw new NotFoundError('Question not found');
  }

  const question = questions[0];

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const gemini = new GoogleGenAI({ apiKey });

  const prompt = `
You are an experienced programming forum answer evaluator.

Evaluate how well the draft answer addresses the original question.

Original Question Title:
${question.title}

Original Question Content:
${question.content}

Draft Answer:
${answerText}

Evaluate based on:
1. Relevance to the original question.
2. Whether the answer addresses the main issue.
3. Technical accuracy and completeness.

Return ONLY valid JSON using this structure:
{
  "level": "strong",
  "note": "A short explanation of how well the answer addresses the question."
}

The level must be exactly one of:
- strong: The answer directly and correctly addresses the question.
- partial: The answer addresses some parts but misses important details.
- weak: The answer is irrelevant, incorrect, or does not address the question.

The note must be a short, specific, and helpful explanation.
`;

  const response = await gemini.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const result = JSON.parse(response.text);

  if (
    !['strong', 'partial', 'weak'].includes(result.level) ||
    typeof result.note !== 'string'
  ) {
    throw new Error('Invalid response format from Gemini');
  }

  return {
    level: result.level,
    note: result.note,
  };
};
