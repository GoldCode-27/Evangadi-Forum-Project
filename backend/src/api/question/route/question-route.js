
import express from 'express';
import {
  createQuestionController,
  getQuestionsController,
  getSingleQuestionController
} from "../controller/question-controller.js";
import {
  createQuestionValidation,
  getQuestionsValidation,
  getSingleQuestionValidation
} from "../validation/question-validator.js";


import { authenticateUser } from '../../../middleware/authentication.js';

import { generateQuestionDraftCoachController} from '../controller/question-controller.js';

import { generateQuestionDraftCoachValidation } from '../validation/question-validator.js';

const questionRouter = express.Router();

questionRouter.use(authenticateUser); // Apply authentication middleware to all routes in this router

// POST /api/questions   Create Question
questionRouter.post('/', createQuestionValidation, createQuestionController);

// GET /api/questions
questionRouter.get("/", getQuestionsValidation, getQuestionsController);

// GET /api/questions/:questionHash
questionRouter.get("/:questionHash", getSingleQuestionValidation, getSingleQuestionController);
questionRouter.post('/draft-coach', generateQuestionDraftCoachValidation, generateQuestionDraftCoachController);

export default questionRouter;
