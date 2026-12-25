import { searchInDocumentService } from "../service/rag.service.js";
export const searchInDocumentController = async (req, res) => {
    const { documentId } = req.params;
    const { query, k } = req.query;

    try {
        // Call the searchInDocument function from the service layer
        const results = await searchInDocumentService(documentId, query, k);
        res.status(200).json({ results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};