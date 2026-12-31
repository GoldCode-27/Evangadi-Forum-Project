import fs from 'node:fs/promises';

import { safeExecute } from '../../../../db/config.js';

import {
  BadRequestError,
  NotFoundError,
} from '../../../utils/errors/index.js';

export const deleteDocumentService = async (documentId, userId) => {
  const parsedDocumentId = Number(documentId);
  const parsedUserId = Number(userId);

  // 1. Validate document ID
  if (!Number.isInteger(parsedDocumentId) || parsedDocumentId < 1) {
    throw new BadRequestError('Document ID must be a positive integer.');
  }

  // 2. Validate user ID
  if (!Number.isInteger(parsedUserId) || parsedUserId < 1) {
    throw new BadRequestError('A valid authenticated user is required.');
  }

  // 3. Verify document ownership
  const documents = await safeExecute(
    `SELECT document_id, storage_path
     FROM documents
     WHERE document_id = ? AND user_id = ?
     LIMIT 1`,
    [parsedDocumentId, parsedUserId],
  );

  if (documents.length === 0) {
    throw new NotFoundError('Document not found.');
  }

  const document = documents[0];

  // 4. Delete PDF file
  if (document.storage_path) {
    try {
      await fs.unlink(document.storage_path);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  // 5. Delete database record
  const result = await safeExecute(
    `DELETE FROM documents
     WHERE document_id = ? AND user_id = ?`,
    [parsedDocumentId, parsedUserId],
  );

  if (result.affectedRows === 0) {
    throw new NotFoundError('Document not found.');
  }

  return {
    id: parsedDocumentId,
  };
};