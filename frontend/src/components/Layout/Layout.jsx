
import { Outlet } from "react-router-dom";

import Navbar from "../Navbar/Navbar";
import Sidebar from "../Sidebar/Sidebar";

import styles from "./Layout.module.css";

function Layout() {
  return (
    <div className={styles.layout}>
      <Navbar />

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
