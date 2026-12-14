import express from 'express';
import authRoutes from './auth/routes/auth.routes.js';
import questionRouter from './question/route/question-route.js';

export const mainRouter = express.Router();

// /api/auth ...auth routes
mainRouter.use('/auth', authRoutes);
mainRouter.use('/questions', questionRouter); 

export default mainRouter;
