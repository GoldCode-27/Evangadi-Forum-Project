import express from 'express';
import { authenticateUser } from "../../../middleware/authentication.js";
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

const questionRouter = express.Router();
questionRouter.use(authenticateUser);

// POST /api/questions   Create Question
questionRouter.post('/', createQuestionValidation, createQuestionController);

// GET /api/questions
questionRouter.get("/", getQuestionsValidation, getQuestionsController);

// GET /api/questions/:questionHash
questionRouter.get("/:questionHash", getSingleQuestionValidation, getSingleQuestionController);

export default questionRouter;
