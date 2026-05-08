import React from "react";
import MentorPage from "./components/MentorPage";
import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";

function Mentor_Page() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <MentorPage />
      </div>
    </div>
  );
}

export default Mentor_Page;
