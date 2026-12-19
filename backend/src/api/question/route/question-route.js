import express from 'express';
import { authenticateUser } from "../../../middleware/authentication.js";
import {searchQuestionsSemanticController,getSimilarQuestionsController} from '../controller/question-controller.js';
import {searchQuestionsSemanticValidation,getSingleQuestionValidation,} from '../validation/question-validator.js';
import {createQuestionController} from '../controller/question-controller.js';
import {createQuestionValidation} from "../validation/question-validator.js";
import { generateQuestionDraftCoachController} from '../controller/question-controller.js';
import { generateQuestionDraftCoachValidation } from '../validation/question-validator.js';

const questionRouter = express.Router();

questionRouter.use(authenticateUser);
// GET /api/questions/search?query=...
// Defined before /:questionHash so "search" is not captured as a hash param
questionRouter.get(
  "/search",
  searchQuestionsSemanticValidation,
  searchQuestionsSemanticController,
);

// GET /api/questions/:questionHash/similar
questionRouter.get(
  '/:questionHash/similar',
  getSingleQuestionValidation,
  getSimilarQuestionsController,
);
questionRouter.use(authenticateUser); // Apply authentication middleware to all routes in this router

questionRouter.post('/', createQuestionValidation, createQuestionController);
questionRouter.post('/draft-coach', generateQuestionDraftCoachValidation, generateQuestionDraftCoachController);

export default questionRouter;
