import { body, param, query } from 'express-validator';
import { validationErrorHandler } from '../../../middleware/validation-handler.js';


export const generateQuestionDraftCoachValidation = [
  body('title')
    .optional()
    .isString()
    .withMessage('Question title must be a string')
    .isLength({ max: 255 })
    .withMessage('Question title must be at most 255 characters')
    .trim(),
  body('content')
    .isString()
    .withMessage('Question content must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Question content is required')
    .isLength({ min: 10 })
    .withMessage('Question content must be at least 10 characters'),
  validationErrorHandler,
];
 
