import React from "react";
import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import CommentPage from "./components/CommentPage";

function Comment_Page() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <CommentPage />
      </div>
    </div>
  );
}

export default Comment_Page;
