import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import SubTopicPage from "./components/SubTopicPage";

function Sub_Topic_Page() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <SubTopicPage />
      </div>
    </div>
  );
}

export default Sub_Topic_Page;
