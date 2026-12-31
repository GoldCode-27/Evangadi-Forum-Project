import express from 'express';
import authRoutes from './auth/routes/auth.routes.js';
import answerRouter from './answers/answer-route.js';
import questionRouter from './question/route/question-route.js';
import ragRouter from './rag/route/rag.route.js';

export const mainRouter = express.Router();

// /api/auth ...auth routes
mainRouter.use('/auth', authRoutes);
mainRouter.use('/answers', answerRouter);
mainRouter.use('/questions', questionRouter);
mainRouter.use('/rag', ragRouter);

export default mainRouter;