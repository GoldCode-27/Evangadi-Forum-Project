import { body } from 'express-validator'
import { validationErrorHandler } from '../../middleware/validation-handler.js'

export const createAnswerValidation = [
    body("questionId")
        .notEmpty()
        .withMessage("Question ID is required")
        .isInt()
        .withMessage("Question ID must be an integer"),

    body("content")
        .isString()
        .withMessage("Answer content must be a string")
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Answer content is required")
        .isLength({ min: 20 })
        .withMessage("Answer must be at least 20 characters long"),
    validationErrorHandler,
];