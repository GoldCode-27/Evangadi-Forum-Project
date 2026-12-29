import { useEffect, useState } from "react";

import styles from "./RagDocuments.module.css";

export default function RagDocuments() {
  // STATE: the chosen file and the error message
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [documents, setDDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  //LOAD LIST: runs when the page opens
  useEffect(() => {
    async function load() {
        try {
            const res = await RagService.listDocument();
            const data = res?.data?.data ?? res?.data ?? res;
            setDDocuments(Array.isArray(data) ? data: data?.document ?? []);
        } catch {
            setError("could not load documents.");
        } finally {
            setLoading(false);
        }
  }
   load();
},[]);
  // SUBMIT: runs when the Upload button is clicked
  function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError("Please choose a PDF first.");
      return;
    }
    setError("");
    console.log("Ready to upload:", file.name); // API call comes in step 2
  }

  return (
    // PAGE: wraps everything
    <div className={styles.page}>
      {/* HEADER: title and description */}
      <header className={styles.card}>
        <h1>Private PDF library</h1>
        <p>
          Upload study or reference PDFs to your own workspace.
        </p>
      </header>

      {/* ERROR: only shows when there is a message */}
      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.columns}>
        {/* LEFT COLUMN: library and upload */}
        <aside className={styles.card}>
          <h2>Library</h2>

          {/* UPLOAD FORM */}
          <form onSubmit={handleSubmit}>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files[0] ?? null)}
            />
            <button type="submit" className={styles.button}>
              Upload
            </button>
          </form>
        {/* document list: loading,emptyor items */}
        {loading ? (
            <p>Loading your library...</p>
        ) : documents.length === 0 ? (
          <p>Your library is empty.</p>
        ) : (
            documents.map((doc) => {
                const id = doc.documentId ?? doc.id;
                return (
                    <button
                    key={id}
                    type="button"
                    className={id === activeId ? styles.activeItem : styles.item}
                    onClick={() => setActiveId(id)}
                    >
                        {doc.title ?? doc.originalName ?? doc.fileName} ({doc.status})
                    </button>
                );
            })
        )}
    </aside>
        {/* RIGHT COLUMN: selected document */}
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
