import { param, query } from 'express-validator';
import { validationErrorHandler } from '../../../middleware/validation-handler.js';

export const validateSearchDocuments = [
  param('documentId')
    .exists().withMessage('Document ID is required')
    .isInt({ min: 1 }).withMessage('Document ID must be a positive integer')
    .toInt(),
  query('query')
    .exists().withMessage('Search query is required')
    .isString().withMessage('Search query must be a string')
    .trim()
    .notEmpty().withMessage('Search query cannot be empty'),
  query('k')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('k must be an integer between 1 and 20')
    .toInt(),
  query('threshold')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('threshold must be between 0 and 1')
    .toFloat(),
  validationErrorHandler,
];

export const validateDeleteDocument = [
  param('documentId')
    .exists()
    .withMessage('Document ID is required')
    .isInt({ min: 1 })
    .withMessage('Document ID must be a positive integer')
    .toInt(),
  validationErrorHandler,
];