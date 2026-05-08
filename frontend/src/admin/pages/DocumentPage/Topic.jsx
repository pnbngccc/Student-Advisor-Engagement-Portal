import React from "react";
import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import TopicPage from "./components/TopicPage";

function Topic_Page() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <TopicPage />
      </div>
    </div>
  );
}

export default Topic_Page;
