import express from 'express';
import { authenticateUser } from '../../middleware/authentication.js';
import { createAnswerController } from './answer.controller.js';
import { createAnswerValidation } from './answer.validation.js';

const answerRouter = express.Router();

answerRouter.use(authenticateUser);
answerRouter.post('/', createAnswerValidation, createAnswerController);

export default answerRouter;
