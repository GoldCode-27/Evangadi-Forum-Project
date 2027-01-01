import { useEffect, useState } from "react";
// SERVICE: talks to the backend
//import * as ragService from "../../services/rag.service";
import styles from "./RagDocuments.module.css";

// HELPER: gets the array out of the server response
async function fetchDocuments() {
  const res = await ragService.listDocuments();
  const data = res?.data?.data ?? res?.data ?? res;
  return Array.isArray(data) ? data : data?.documents ?? [];
}

export default function RagDocuments() {
  // STATE
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeId, setActiveId] = useState(null);

  // LOAD LIST: runs when the page opens
  useEffect(() => {
    fetchDocuments()
      .then(setDocuments)
      .catch(() => setError("Could not load documents."))
      .finally(() => setLoading(false));
  }, []);

  // SUBMIT: upload the PDF
  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!file) {
      setError("Please choose a PDF first.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      await ragService.uploadPdf(file);
      form.reset(); // clears the file input
      setFile(null);
      setDocuments(await fetchDocuments());
    } catch {
      setError("Upload or refresh failed. Reload to check your list.");
    } finally {
      setUploading(false);
    }
  }

  // DELETE: remove a document
  async function handleDelete(id) {
    if (!window.confirm("Delete this document?")) return;
    setError("");
    try {
      await ragService.deleteDocument(id);
      setDocuments((docs) => docs.filter((d) => (d.documentId ?? d.id) !== id));
      if (id === activeId) setActiveId(null);
    } catch {
      setError("Could not delete the document.");
    }
  }

  return (
    // PAGE
    <div className={styles.page}>
      {/* HEADER */}
      <header className={styles.card}>
        <h1>Private PDF library</h1>
        <p>Upload study or reference PDFs to your own workspace.</p>
      </header>

      {/* ERROR */}
      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.columns}>
        {/* LEFT COLUMN */}
        <aside className={styles.card}>
          <h2>Library</h2>

          {/* UPLOAD FORM */}
          <form onSubmit={handleSubmit}>
            <input
              type="file"
              accept="application/pdf"
              disabled={uploading}
              onChange={(e) => setFile(e.target.files[0] ?? null)}
            />
            <button type="submit" className={styles.button} disabled={uploading}>
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </form>

          {/* DOCUMENT LIST */}
          {loading ? (
            <p>Loading your library...</p>
          ) : documents.length === 0 ? (
            <p>Your library is empty.</p>
          ) : (
            documents.map((doc) => {
              const id = doc.documentId ?? doc.id;
              return (
                <div key={id} className={styles.row}>
                  {/* SELECT */}
                  <button
                    type="button"
                    className={id === activeId ? styles.activeItem : styles.item}
                    onClick={() => setActiveId(id)}
                  >
                    {doc.title ?? doc.originalName ?? doc.fileName} ({doc.status})
                  </button>
                  {/* DELETE */}
                  <button type="button" onClick={() => handleDelete(id)}>
                    Delete
                  </button>
                </div>
              );
            })
          )}
        </aside>

        {/* RIGHT COLUMN */}
        <section className={styles.card}>
          <p>
            {activeId === null
              ? "Choose a document from the library."
              : "Document selected."}
          </p>
        </section>
      </div>
    </div>
  );
}
