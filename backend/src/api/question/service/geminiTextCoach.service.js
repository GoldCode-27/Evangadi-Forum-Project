
import { GoogleGenAI } from '@google/genai';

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
