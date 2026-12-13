import { StatusCodes } from "http-status-codes";
import {
  createQuestionWithVectorService,
  getQuestionsService,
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


