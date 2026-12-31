import express from 'express';
import { authenticateUser } from '../../../middleware/authentication.js';

import {
  searchInDocumentController,
  deleteDocumentController,
} from '../controller/rag.controller.js';

import {
  validateSearchDocuments,
  validateDeleteDocument,
} from '../validation/rag.validator.js';

const ragRouter = express.Router();

// Search document
ragRouter.get(
  '/documents/:documentId/search',
  authenticateUser,
  validateSearchDocuments,
  searchInDocumentController,
);

// Delete document
ragRouter.delete(
  '/documents/:documentId',
  authenticateUser,
  validateDeleteDocument,
  deleteDocumentController,
);

export default ragRouter;