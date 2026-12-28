import express from "express";
import { authenticateUser } from "../../../middleware/authentication.js";
import { searchInDocumentController } from "../controller/rag.controller.js";
import { validateSearchDocuments } from "../validation/rag.validator.js";
const ragRouter = express.Router();

// ragRouter.use(authenticateUser);
ragRouter.get(
  '/documents/:documentId/search', authenticateUser,
  validateSearchDocuments,
  searchInDocumentController,
);

export default ragRouter;