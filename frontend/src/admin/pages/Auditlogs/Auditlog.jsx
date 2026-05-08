import React from "react";
import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import AuditLogs from "./components/Auditlogs";

function Auditlog() {
  return (
    <div>
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <AuditLogs />
      </div>
    </div>
  );
}

export default Auditlog;
