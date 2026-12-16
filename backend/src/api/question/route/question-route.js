import express from 'express';

import {
  createQuestionController,
  generateQuestionDraftCoachController,
  assessAnswerAgainstQuestionController,
} from '../controller/question-controller.js';

import {
  createQuestionValidation,
  generateQuestionDraftCoachValidation,
  assessAnswerAgainstQuestionValidation,
} from '../validation/question-validator.js';

import { authenticateUser } from '../../../middleware/authentication.js';

const questionRouter = express.Router();

questionRouter.use(authenticateUser); // Apply authentication middleware to all routes in this router

questionRouter.post('/', createQuestionValidation, createQuestionController);

questionRouter.post(
  '/draft-coach',
  generateQuestionDraftCoachValidation,
  generateQuestionDraftCoachController
);

questionRouter.post(
  '/:questionHash/answer-fit',
  assessAnswerAgainstQuestionValidation,
  assessAnswerAgainstQuestionController
);

export default questionRouter;
