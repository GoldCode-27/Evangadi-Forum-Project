import { BookOpen, CircleHelp, Home, LogOut, MessageSquare, Plus } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import styles from "./Sidebar.module.css";

function Sidebar() {
  const { user, logout } = useAuth();
  const userName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "Member";
  const initials =
    [user?.firstName, user?.lastName]
      .filter(Boolean)
      .map((name) => name[0])
      .join("")
      .toUpperCase() || "M";
  const menuItems = [
    { title: "Home", path: "/dashboard", icon: Home },
    { title: "Your Topics", path: "/my-questions", icon: MessageSquare },
    { title: "Knowledge Base", path: "/rag-documents", icon: BookOpen },
  ];

  return (
    <aside className={styles.sidebar}>
      <Link to="/dashboard" className={styles.brand}>
        <span className={styles.brandMark} aria-hidden="true">
          <CircleHelp size={18} />
        </span>
        <span>
          <strong>Evangadi Forum</strong>
          <small>Learn together. Ask with context.</small>
        </span>
      </Link>

      <div className={styles.navLabel}>Navigate</div>
      <nav className={styles.navigation} aria-label="Main navigation">
        {menuItems.map(({ title, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
            }
          >
            <Icon size={16} aria-hidden="true" />
            <span>{title}</span>
          </NavLink>
        ))}
      </nav>

      <div className={styles.sidebarBottom}>
        <Link to="/questions/ask" className={styles.newQuestion}>
          <Plus size={15} aria-hidden="true" />
          New Question
        </Link>
        <div className={styles.profile}>
          <span className={styles.avatar} aria-hidden="true">
            {initials}
          </span>
          <span className={styles.profileName}>
            <strong>{userName}</strong>
            <small>Member</small>
          </span>
        </div>
        <button type="button" className={styles.sidebarLogout} onClick={logout}>
          <LogOut size={14} aria-hidden="true" />
          Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
