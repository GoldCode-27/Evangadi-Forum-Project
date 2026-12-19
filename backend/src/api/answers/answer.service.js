import { safeExecute } from '../../../db/config.js'
import { BadRequestError, NotFoundError } from '../../utils/errors/index.js'

export const createAnswerService = async ({ questionId, content, userId }) => {
  // 1. Check if the question exists and verify its owner
  const questions = await safeExecute(
    "SELECT id, user_id FROM questions WHERE id = ?",
    [questionId]
  );

  if (questions.length === 0) {
    throw new NotFoundError("Question not found");
  }

  // 2. Make sure the user is not answering their own question
  if (Number(questions[0].user_id) === Number(userId)) {
    throw new BadRequestError("You cannot answer your own question");
  }

  // 3. Insert answer into the database
  const insertResult = await safeExecute(
    "INSERT INTO answers (question_id, user_id, content) VALUES (?, ?, ?)",
    [questionId, userId, content]
  );

  // 4. Retrieve the newly created answer along with the author's information
  const rows = await safeExecute(
    `SELECT
       a.id,
       a.question_id AS questionId,
       a.content,
       a.created_at AS createdAt,
       a.updated_at AS updatedAt,
       u.id AS authorId,
       u.first_name AS firstName,
       u.last_name AS lastName
     FROM answers a
     JOIN users u ON u.id = a.user_id
     WHERE a.id = ?`,
    [insertResult.insertId]
  );

  const row = rows[0];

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