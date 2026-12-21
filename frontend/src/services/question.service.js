import { apiClient } from './core/api.client.js';

const getQuestions = async (filters = {}) => {
  const response = await apiClient.get('/api/questions', { params: filters });
  const questions = response.data?.data;

  if (!Array.isArray(questions)) {
    throw new Error('The server returned an invalid question list.');
  }

  return questions;
};

const getSingleQuestion = async questionHash => {
  const response = await apiClient.get(
    `/api/questions/${encodeURIComponent(questionHash)}`,
  );
  const result = response.data;

  if (!result?.question || !Array.isArray(result.answers)) {
    throw new Error('The server returned invalid question details.');
  }

  return result;
};

const assessAnswerFit = async (questionHash, answerText) => {
  const response = await apiClient.post(
    `/api/questions/${encodeURIComponent(questionHash)}/answer-fit`,
    { answerText },
  );
  const result = response.data?.data;

  if (!result || typeof result.level !== 'string') {
    throw new Error('The server returned an invalid answer-fit result.');
  }

  return result;
};

const createQuestion = async question => {
  const response = await apiClient.post('/api/questions', question);
  return response.data;
};

const generateQuestionDraftCoach = async draft => {
  const response = await apiClient.post('/api/questions/draft-coach', draft);
  const result = response.data?.data;

  if (!Array.isArray(result?.tips)) {
    throw new Error('The server returned invalid question suggestions.');
  }

  return result;
};

export const questionService = {
  getQuestions,
  getSingleQuestion,
  assessAnswerFit,
  createQuestion,
  generateQuestionDraftCoach,
};
