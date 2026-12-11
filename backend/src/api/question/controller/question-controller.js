import { StatusCodes } from "http-status-codes";
import {
  searchQuestionsSemanticService,
  getSimilarQuestionsService,
} from "../service/question.service.js"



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