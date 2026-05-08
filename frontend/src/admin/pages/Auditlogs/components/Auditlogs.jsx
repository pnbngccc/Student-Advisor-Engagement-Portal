import React, { useEffect, useState } from "react";
import axios from "axios";
import Pagination from "../../../../components/Pagination/Pagination";

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState("desc"); 
  const [filterAction, setFilterAction] = useState(""); 
  const itemsPerPage = 100;

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const storedUser = localStorage.getItem("user");
        const token = storedUser ? JSON.parse(storedUser).token : null;

        const res = await axios.get(
          "http://localhost:8080/api/auth/auditlogs",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setLogs(res.data);
        setSuccessMessage("Hiển thị nhật ký thành công!");
      } catch (err) {
        console.error("Lỗi khi lấy audit logs:", err);
        setErrorMessage(
          "Không tải được danh sách nhật ký. Vui lòng thử lại!"
        
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, []);

 
  useEffect(() => {
    if (successMessage || errorMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
        setErrorMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, errorMessage]);

  if (loading) return <p>Đang tải audit logs...</p>;

 
  const filteredLogs = logs.filter((log) =>
    filterAction ? log.action === filterAction : true
  );


  const sortedLogs = [...filteredLogs].sort((a, b) =>
    sortOrder === "desc"
      ? new Date(b.createdAt) - new Date(a.createdAt)
      : new Date(a.createdAt) - new Date(b.createdAt)
  );

  
  const indexOfLastLog = currentPage * itemsPerPage;
  const indexOfFirstLog = indexOfLastLog - itemsPerPage;
  const currentLogs = sortedLogs.slice(indexOfFirstLog, indexOfLastLog);
  const totalPages = Math.ceil(sortedLogs.length / itemsPerPage);

  const actionOptions = Array.from(new Set(logs.map((log) => log.action)));

  return (
    <div className="container my-4">
      {successMessage && (
        <div className="alert alert-success alert-dismissible fade show">
          {successMessage}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccessMessage("")}
          ></button>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-danger alert-dismissible fade show">
          {errorMessage}
          <button
            type="button"
            className="btn-close"
            onClick={() => setErrorMessage("")}
          ></button>
        </div>
      )}
      <div className="d-flex justify-content-between align-items-center">
        <h4 className="text-success fw-bold">NHẬT KÝ HOẠT ĐỘNG</h4>
        <div className="filter-controls mb-3">
          <select
            className="form-select w-auto"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="desc">Mới nhất</option>
            <option value="asc">Cũ nhất</option>
          </select>

          <select
            className="form-select w-auto"
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
          >
            <option value="">Tất cả hoạt động</option>
            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-success">
            <tr className="text-center">
              <th>ID</th>

              <th>Vai trò</th>
              <th>Hoạt động</th>
              <th>Chi tiết</th>
              <th>Ngày</th>
            </tr>
          </thead>
          <tbody>
            {currentLogs.length > 0 ? (
              currentLogs.map((log) => (
                <tr key={log.id} className="text-center">
                  <td>{log.id}</td>
                
                  <td>{log.User?.role || "N/A"}</td>
                  <td>{log.action}</td>
                  <td
                    style={{
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                      textAlign: "left",
                    }}
                  >
                    {log.details}
                  </td>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="text-center text-muted py-3">
                  Không có nhật ký hoạt động nào
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    
      <div className="pagination-container">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
};

export default AuditLogs;
