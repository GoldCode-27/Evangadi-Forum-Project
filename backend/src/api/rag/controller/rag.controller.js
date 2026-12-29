import { searchInDocumentService } from '../service/reg.service.js';
import { deleteDocumentService } from '../service/rag.service.js';

export const searchInDocumentController = async (req, res, next) => {
  const { documentId } = req.params;
  const { query, k, threshold } = req.query;

  try {
    const results = await searchInDocumentService(
      documentId,
      req.user.id,
      query,
      k,
      threshold,
    );
    res.status(200).json({
      success: true,
      message: 'Ranked chunk excerpts',
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDocumentController = async (req, res, next) => {
  const { documentId } = req.params;

  try {
    const result = await deleteDocumentService(
      documentId,
      req.user.id,
    );

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};