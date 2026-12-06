
import express from 'express';

import { authenticateUser } from '../../../middleware/authentication.js';

import {
  generateQuestionDraftCoachController, } from '../controller/question.controller.js';

import {
  generateQuestionDraftCoachValidation,
} from '../validation/question-validator.js';

const questionRouter = express.Router();

questionRouter.post(
  '/draft-coach',
  authenticateUser,
  generateQuestionDraftCoachValidation,
  generateQuestionDraftCoachController,
);

export default questionRouter;
