import { body, param, query } from 'express-validator';

export const validateSearchDocuments = [
  param('documentId')
    .exists().withMessage('Document ID is required')
    .isInt().withMessage('Document ID must be an integer'),
  query('query')
    .exists().withMessage('Search query is required')
    .isString().withMessage('Search query must be a string'),
  query('k')
    .optional()
    .isInt({ min: 5 }).withMessage('k must be a positive integer')
];