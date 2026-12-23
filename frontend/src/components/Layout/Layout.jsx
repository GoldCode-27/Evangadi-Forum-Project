
import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../Navbar/Navbar";
import Sidebar from "../Sidebar/Sidebar";
import { useAuth } from "../../contexts/AuthContext";

import styles from "./Layout.module.css";

const pageTitles = {
  "/dashboard": "Home",
  "/questions/ask": "Ask a Question",
  "/my-questions": "My Questions",
  "/rag-documents": "Knowledge Base",
};

export function Layout() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const isQuestionDetail =
    pathname.startsWith("/questions/") && pathname !== "/questions/ask";
  const title = isQuestionDetail
    ? "Discussion"
    : pageTitles[pathname] || "Evangadi Forum";
  const subtitle = isQuestionDetail
    ? "Read the thread, review related topics, and reply with markdown if you can help."
    : "Learn together. Ask with context.";

  return (
    <div className={styles.layout}>
      <Sidebar />
      <div className={styles.workspace}>
        <Navbar
          title={title}
          subtitle={subtitle}
          user={user}
          onLogout={logout}
        />
        <main className={styles.content}>
          <Outlet />
        </main>
        <footer className={styles.footer}>
          <div className={styles.footerAbout}>
            <strong>Evangadi Forum</strong>
            <p>
              A practice space for technical Q&amp;A, peer feedback, and
              AI-assisted search, built for Evangadi learners and mentors.
            </p>
            <small>© 2026 Evangadi Forum. For educational use.</small>
          </div>
          <nav className={styles.footerLinks} aria-label="Footer navigation">
            <a href="#about">About</a>
            <a href="#privacy">Privacy</a>
            <a href="#terms">Terms</a>
            <a href="#contact">Contact</a>
          </nav>
        </footer>
      </div>
    </div>
  );
}

export default Layout;
