import express from 'express';
import * as questionController from '../controller/question-controller.js';
import * as questionValidation from '../validation/question-validator.js';


import { authenticateUser } from '../../../middleware/authentication.js';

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
