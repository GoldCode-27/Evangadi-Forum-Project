import { LogOut } from "lucide-react";
import styles from "./Navbar.module.css";

export default function Navbar({ title, user, onLogout }) {
  const userName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "Account";
  const initials =
    [user?.firstName, user?.lastName]
      .filter(Boolean)
      .map((name) => name[0])
      .join("")
      .toUpperCase() || "A";

  return (
    <header className={styles.navbar}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.userActions}>
        <span className={styles.userName}>{userName}</span>
        <span className={styles.avatar} aria-hidden="true">
          {initials}
        </span>
        <button
          type="button"
          className={styles.logout}
          onClick={onLogout}
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}