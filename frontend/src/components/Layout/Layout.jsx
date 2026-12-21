
import { Outlet, useLocation } from "react-router-dom";

import Navbar from "../Navbar/Navbar";
import Sidebar from "../Sidebar/Sidebar";
import { useAuth } from "../../contexts/AuthContext";

import styles from "./Layout.module.css";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/questions/ask": "Ask a Question",
  "/my-questions": "My Questions",
  "/rag-documents": "RAG Documents",
};

export function Layout() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const title =
    pageTitles[pathname] ||
    (pathname.startsWith("/questions/") ? "Question Details" : "Evangadi Forum");

  return (
    <div className={styles.layout}>
      <Navbar title={title} user={user} onLogout={logout} />

      <div className={styles.mainContainer}>
        <Sidebar />

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
