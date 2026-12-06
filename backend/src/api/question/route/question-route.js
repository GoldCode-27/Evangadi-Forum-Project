import express from 'express';
import { authenticateUser } from "../../../middleware/authentication.js";
import {
  createQuestionController,
} from "../controller/question-controller.js";
import {
  createQuestionValidation,
} from "../validation/question-validator.js";

const questionRouter = express.Router();
questionRouter.use(authenticateUser);

// POST /api/questions   Create Question
questionRouter.post('/questions', createQuestionValidation, createQuestionController);

export default questionRouter;
