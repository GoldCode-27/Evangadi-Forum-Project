import { StatusCodes } from "http-status-codes";
import {searchQuestionsSemanticService,getSimilarQuestionsService} from '../service/question-service.js';
import { generateQuestionDraftCoachService } from '../service/geminiTextCoach.service.js';
import {createQuestionWithVectorService} from "../service/question-service.js";
// ============================================================
// CONTROLLER: Semantic Search
// Route: GET /api/questions/search?query=...&k=5&threshold=0.75
// Access: Protected (JWT required)
// ============================================================
// Unlike a SQL LIKE search, this converts the user's text query
// into a vector embedding via Gemini, then finds questions whose
// stored embeddings are mathematically similar (cosine similarity).
// This means it understands meaning, not just matching keywords.
export const searchQuestionsSemanticController = async (req, res, next) => {
  try {
    const query = req.query.query;
    // Validation middleware already coerces k (.toInt()) and threshold (.toFloat()).
    // Pass them as-is; undefined means "use the service/env default".
    const { data, meta } = await searchQuestionsSemanticService({
      query,
      k: req.query.k,
      threshold: req.query.threshold,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Semantic search completed successfully",
      data,
      meta,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// CONTROLLER: Similar Questions
// Route: GET /api/questions/:questionHash/similar
// Access: Protected (JWT required)
// ============================================================
// Given a specific question's hash, finds other questions that
// are semantically similar by comparing their stored vector
// embeddings. The source question itself is excluded from results.
export const getSimilarQuestionsController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;
    // Pass coerced query params as-is; undefined means "use the service/env default".
    const { data, meta } = await getSimilarQuestionsService({
      questionHash,
      k: req.query.k,
      threshold: req.query.threshold,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Similar questions fetched successfully",
      data,
      meta,
    });
  } catch (error) {
    next(error);
  }
};

export const createQuestionController = async (req, res, next) => {
  try {
    // Pull validated fields from the request body
    const { title, content } = req.body;

    // req.user.id comes from the JWT middleware — it's the logged-in user's ID
    const result = await createQuestionWithVectorService({
      userId: req.user.id,
      title,
      content,
    });

    // 201 Created — standard HTTP status for a successfully created resource
    res.status(StatusCodes.CREATED).json({
      success: true,
      message: "Question posted successfully.",
      data: result.question, // returns the newly created question row
    });
  } catch (error) {
    next(error); // passes any error to the global error handler middleware
  }
};

export const generateQuestionDraftCoachController = async (req, res, next,) => {
  
  try {
    const { title, content } = req.body;

    const result = await generateQuestionDraftCoachService({title, content,});

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Draft suggestions generated',
      data: {
        tips: result.suggestions,
      },
    });
  } catch (error) {
    next(error);
  }
};
