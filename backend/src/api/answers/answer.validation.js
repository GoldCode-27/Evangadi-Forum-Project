import { body } from 'express-validator'

export const createAnswerValidation = [
    body("questionId")
        .notEmpty()
        .withMessage("Question ID is required")
        .isint()
        .withMessage("Question ID must be an integer"),

    body("content")
        .trim()
        .notEmpty()
        .withMessage("Answer content is required")
        .isLength({ min: 20 })
        .withMessage("Answer must be at least 20 characters long"),  
];