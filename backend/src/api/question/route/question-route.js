import express from 'express';
import * as questionController from '../controller/question-controller.js';
import * as questionValidation from '../validation/question-validator.js';


import { authenticateUser } from '../../../middleware/authentication.js';

const questionRouter = express.Router();
import express from 'express';
import { authenticateUser } from "../../../middleware/authentication.js";
import {
  searchQuestionsSemanticController,
  getSimilarQuestionsController,
} from '../controller/question-controller.js';
import {
  searchQuestionsSemanticValidation,
  getSingleQuestionValidation,
} from '../validation/question-validator.js';

const questionRouter = express.Router();

questionRouter.use(authenticateUser); // Apply authentication middleware to all routes in this router

// POST /api/questions   Create Question
questionRouter.post('/', questionValidation.createQuestionValidation, questionController.createQuestionController);

questionRouter.post('/draft-coach', questionValidation.generateQuestionDraftCoachValidation, questionController.generateQuestionDraftCoachController
); 

questionRouter.post('/:questionHash/answer-fit', questionValidation.assessAnswerAgainstQuestionValidation, questionController.assessAnswerAgainstQuestionController);

// GET /api/questions
questionRouter.get("/", questionValidation.getQuestionsValidation, questionController.getQuestionsController);

// GET /api/questions/:questionHash
questionRouter.get("/:questionHash", questionValidation.getSingleQuestionValidation, questionController.getSingleQuestionController);

export default questionRouter;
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

export default questionRouter;

