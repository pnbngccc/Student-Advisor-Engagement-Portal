import React from "react";
import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import StudentPage from "./components/StudentPage";

function Student_Page() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <StudentPage />
      </div>
    </div>
  );
}

export default Student_Page;
