import React from "react";
import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import PostPage from "./components/PostPage";

function Post_Page() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <PostPage />
      </div>
    </div>
  );
}

export default Post_Page;
