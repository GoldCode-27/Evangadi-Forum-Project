import express from 'express';
import { authenticateUser } from "../../../middleware/authentication.js";
import {
  searchQuestionsSemanticController,
  getSimilarQuestionsController,
} from '../controller/questionController.js';
import {
  searchQuestionsSemanticValidation,
  getSingleQuestionValidation,
} from '../validation/questionValidation.js';

const router = express.Router();

router.use(authenticateUser);
// GET /api/questions/search?query=...
// Defined before /:questionHash so "search" is not captured as a hash param
router.get(
  "/search",
  searchQuestionsSemanticValidation,
  searchQuestionsSemanticController,
);

// GET /api/questions/:questionHash/similar
router.get(
  '/:questionHash/similar',
  getSingleQuestionValidation,
  getSimilarQuestionsController,
);

export default router;

