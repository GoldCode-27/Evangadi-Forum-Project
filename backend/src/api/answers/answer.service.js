import { safeExecute } from '../../../db/config.js';
import { BadRequestError, NotFoundError } from '../../utils/errors/index.js';

export const createAnswerService = async ({ questionId, content, userId }) => {
  const questions = await safeExecute(
    'SELECT question_id AS id, user_id FROM questions WHERE question_id = ?',
    [questionId],
  );

  if (questions.length === 0) {
    throw new NotFoundError('Question not found');
  }

  if (Number(questions[0].user_id) === Number(userId)) {
    throw new BadRequestError('You cannot answer your own question');
  }

  const insertResult = await safeExecute(
    'INSERT INTO answers (question_id, user_id, content) VALUES (?, ?, ?)',
    [questionId, userId, content],
  );

  const rows = await safeExecute(
    `SELECT
       a.answer_id AS id,
       a.question_id AS questionId,
       a.content,
       a.created_at AS createdAt,
       a.updated_at AS updatedAt,
       u.user_id AS authorId,
       u.first_name AS firstName,
       u.last_name AS lastName
     FROM answers a
     JOIN users u ON u.user_id = a.user_id
     WHERE a.answer_id = ?`,
    [insertResult.insertId],
  );

  const row = rows[0];
  if (!row) {
    throw new Error('The answer was saved but could not be retrieved.');
  }

  return {
    id: row.id,
    questionId: row.questionId,
    content: row.content,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: {
      id: row.authorId,
      firstName: row.firstName,
      lastName: row.lastName,
    },
  };
};