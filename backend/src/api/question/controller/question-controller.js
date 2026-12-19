
import { StatusCodes } from 'http-status-codes';

import {
  generateQuestionDraftCoachService,
  assessAnswerAgainstQuestionService,
} from '../service/geminiTextCoach.service.js';

import {
  createQuestionWithVectorService,
  getQuestionsService,
  getSingleQuestionService
} from "../service/question-service.js";

// Create Question
// Route: POST /api/questions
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

// List Questions
// Route: GET /api/questions
export const getQuestionsController = async (req, res, next) => {
  try {
    // Bundle query params and the authenticated user's ID into a filters object
    const filters = {
      search: req.query.search, // optional keyword filter
      mine: req.query.mine, // optional boolean — "show only my questions"
      userId: req.user.id, // needed to apply the 'mine' filter in the service
    };

    // Service builds the dynamic SQL query based on which filters are present
    const { data: questions, meta } = await getQuestionsService(filters);

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Questions fetched successfully.",
      data: questions,
      meta: {
        limit: 100, // max records per request (hardcoded per spec)
        total: meta.total, // total matching records found
        sortBy: "newest",
        sortOrder: "desc",
      },
    });
  } catch (error) {
    next(error);
  }
};


export const getSingleQuestionController = async (req, res, next) => {
  try {
    // questionHash is the 16-char hex identifier from the URL param
    const { questionHash } = req.params;

    // Service returns the question object and its array of answers
    // If the hash doesn't match any record, the service throws a NotFoundError (404)
    const { question, answers } = await getSingleQuestionService({
      questionHash,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Question fetched successfully",
      question,
      answers,
      answersMeta: {
        limit: 100,
        total: answers.length, // count the answers returned
      },
    });
  } catch (error) {
    next(error);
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

export const assessAnswerAgainstQuestionController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;
    const { answerText } = req.body;

    const result = await assessAnswerAgainstQuestionService({
      questionHash,
      answerText,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Answer fit assessed',
      data: {
        level: result.level,
        note: result.note,
      },
    });
  } catch (error) {
    next(error);
  }
};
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