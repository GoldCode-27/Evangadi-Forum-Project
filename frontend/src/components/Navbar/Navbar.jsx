import { useState } from "react";
import { LogOut, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import styles from "./Navbar.module.css";

export default function Navbar({ title, subtitle, user, onLogout }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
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

  const handleSearch = (event) => {
    event.preventDefault();
    const search = query.trim();
    navigate(search ? `/dashboard?q=${encodeURIComponent(search)}` : "/dashboard");
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
      <form className={styles.search} onSubmit={handleSearch} role="search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search questions by keyword..."
          aria-label="Search questions by keyword"
        />
      </form>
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
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
