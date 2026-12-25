import express from "express";
import { searchInDocumentController } from "../controller/rag.controller.js";
import { validateSearchDocuments } from "../validation/rag.validator.js";
const ragRouter = express.Router();

ragRouter.get('/documents/:documentId/search', validateSearchDocuments, searchInDocumentController);
