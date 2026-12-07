
import { NavLink } from "react-router-dom";
import { Home, PlusCircle, MessageSquare, Files } from "lucide-react";
import styles from "./Sidebar.module.css";

function Sidebar() {
    const menuItems = [
        { title: "Dashboard", path: "/dashboard", icon: Home },
        { title: "Ask Question", path: "/questions/ask", icon: PlusCircle },
        { title: "My Questions", path: "/my-questions", icon: MessageSquare },
        { title: "RAG Documents", path: "/rag-documents", icon: Files },
    ];

    return (
        <aside className={styles.sidebar}>
            <div className={styles.sidebarHeader}>
                <h3>Forum Menu</h3>
            </div>

            <nav className={styles.navigation}>
                {menuItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                isActive
                                    ? `${styles.navLink} ${styles.active}`
                                    : styles.navLink
                            }
                        >
                            <Icon size={20} />
                            <span>{item.title}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className={styles.sidebarFooter}>
                <p>Evangadi Forum</p>
                <small>Community of Developers</small>
            </div>
        </aside>
    );
}

export default Sidebar;
