import { apiClient } from './core/api.client.js';

export const postAnswer = async (questionId, content) => {
  const response = await apiClient.post('/api/answers', {
    questionId,
    content,
  });
  const answer = response.data?.data;

  if (!answer || typeof answer.content !== 'string') {
    throw new Error('The server returned an invalid answer.');
  }

  return answer;
};
