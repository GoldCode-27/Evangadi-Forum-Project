import { Link } from "react-router-dom";

export function Dashboard() {
  return (
    <div style={{ padding: "24px" }}>
      <h1>Dashboard</h1>
      <p>Dashboard page is still under construction.</p>
      <Link to="/questions/test-hash">Go to sample Question Detail</Link>
    </div>
  );
}

export default Dashboard;