import "./page.css";
import Sidebar from "../Sidebar/Sidebar";
import Topbar from "../Topbar/Topbar";
import Dashboard from "../Dashboard/Dashboard";

function HomepageAdmin() {
  return (
    <div>
      <Sidebar />

      <div className="main-content">
        <Topbar />
        <Dashboard />
      </div>
    </div>
  );
}

export default HomepageAdmin;
