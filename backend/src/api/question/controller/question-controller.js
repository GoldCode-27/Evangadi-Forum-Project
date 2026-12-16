
import { StatusCodes } from 'http-status-codes';

import {
  generateQuestionDraftCoachService,
  assessAnswerAgainstQuestionService,
} from '../service/geminiTextCoach.service.js';

import {
  createQuestionWithVectorService,
} from "../service/question-service.js";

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