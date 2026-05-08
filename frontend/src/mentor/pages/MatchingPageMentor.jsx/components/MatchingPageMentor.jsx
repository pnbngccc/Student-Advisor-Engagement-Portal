import { useContext, useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { UserContext } from "../../../../utils/Context";
import Hero from "../../../../components/Hero/Hero";
import mentorHero from "../../../../assets/image/mentor-hero.png";
import Pagination from "../../../../components/Pagination/Pagination";

function MatchingPageMentor() {
  const { currentUser } = useContext(UserContext);
  const [matchingStudents, setMatchingStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const fetchConnections = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/connection", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        return res.data.data;
      }
    } catch (err) {
      console.error("Fetch connections error:", err);
    }
    return [];
  };

  const fetchMatchingStudents = async (connectionsData = []) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:8080/api/matching/${currentUser.id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.data.success) {
        const merged = res.data.data.map((s) => {
          const conn = connectionsData.find(
            (c) => c.studentId === s.student.id
          );
          return {
            ...s,
            connectionStatus: conn ? conn.status : null,
            connectionId: conn ? conn.id : null,
          };
        });
        setMatchingStudents(merged);
      }
    } catch (err) {
      console.error("Fetch matching students error:", err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      const cons = await fetchConnections();
      await fetchMatchingStudents(cons);
    };
    loadData();
  }, []);

  const handleConnect = async (studentId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        "http://localhost:8080/api/connection",
        { mentorId: currentUser.id, studentId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Swal.fire("Thành công", "Đã gửi yêu cầu kết nối", "success");
      const cons = await fetchConnections();
      fetchMatchingStudents(cons);
    } catch (err) {
      console.error("Connect error:", err);
      Swal.fire("Lỗi", "Không thể gửi yêu cầu kết nối", "error");
    }
  };

  const handleUpdateStatus = async (id, action, successMsg, errorMsg) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:8080/api/connection/${id}`,
        { action },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      Swal.fire("Thành công", successMsg, "success");
      const cons = await fetchConnections();
      fetchMatchingStudents(cons);
    } catch (err) {
      console.error(`${action} error:`, err);
      Swal.fire("Lỗi", errorMsg, "error");
    }
  };

  const filteredStudents = matchingStudents.filter(
    (s) => statusFilter === "all" || s.connectionStatus === statusFilter
  );

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);
  const currentStudents = filteredStudents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <>
      <Hero
        title="Kết nối cùng sinh viên"
        subtitle="Chấp nhận, từ chối hoặc duy trì các kết nối để hỗ trợ sinh viên tốt hơn trong học tập và định hướng"
        background={mentorHero}
      />

      <div className="container py-4">
        <div className="filter-controls mb-3">
          <select
            className="form-select w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tất cả</option>
            <option value="pending">Đang chờ</option>
            <option value="accepted">Đã kết nối</option>
            <option value="rejected">Đã từ chối</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>
        <div className="table-wrapper">
          <div className="table-responsive">
            <table className="table table-hover align-middle text-center">
              <thead className="table-success">
                <tr>
                  <th>ID</th>
                  <th>MSSV</th>
                  <th>Họ và tên</th>
                  <th>Chủ đề</th>
                  <th>Mục tiêu</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {currentStudents
                  .filter(
                    (s) =>
                      statusFilter === "all" ||
                      s.connectionStatus === statusFilter
                  )
                  .map((s, idx) => (
                    <tr key={s.id}>
                      <td>{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                      <td>{s.student?.id || "-"}</td>
                      <td>{s.student?.user?.fullname}</td>
                      <td>{s.student?.topic || "-"}</td>
                      <td>{s.student?.goal || "-"}</td>
                      <td>
                        {s.connectionStatus === "pending" && (
                          <span className="badge bg-warning">Đang chờ</span>
                        )}
                        {s.connectionStatus === "accepted" && (
                          <span className="badge bg-success">Đã kết nối</span>
                        )}
                        {s.connectionStatus === "rejected" && (
                          <span className="badge bg-danger">Đã từ chối</span>
                        )}
                        {s.connectionStatus === "cancelled" && (
                          <span className="badge bg-secondary">Đã hủy</span>
                        )}

                        {!s.connectionStatus && (
                          <span className="badge bg-secondary">
                            Chưa kết nối
                          </span>
                        )}
                      </td>

                      <td>
                        <div className="d-flex flex-wrap align-items-center justify-content-center gap-1">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => setSelectedStudent(s.student)}
                          >
                            Xem
                          </button>
                          {s.connectionStatus === "pending" && (
                            <>
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() =>
                                  handleUpdateStatus(
                                    s.connectionId,
                                    "accept",
                                    "Đã chấp nhận kết nối",
                                    "Không thể chấp nhận kết nối"
                                  )
                                }
                              >
                                Đồng ý
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() =>
                                  handleUpdateStatus(
                                    s.connectionId,
                                    "reject",
                                    "Đã từ chối kết nối",
                                    "Không thể từ chối kết nối"
                                  )
                                }
                              >
                                Từ chối
                              </button>
                            </>
                          )}

                          {s.connectionStatus === "accepted" && (
                            <>
                              <button
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() =>
                                  handleUpdateStatus(
                                    s.connectionId,
                                    "cancel",
                                    "Đã hủy kết nối",
                                    "Không thể hủy kết nối"
                                  )
                                }
                              >
                                Hủy
                              </button>
                            </>
                          )}

                          {!s.connectionStatus && (
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => handleConnect(s.student.id)}
                            >
                              Kết nối
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="pagination-wrapper">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </div>

        {selectedStudent && (
          <div
            className="modal show d-block"
            tabIndex="-1"
            style={{ background: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5>Thông tin sinh viên</h5>
                  <button
                    className="btn-close"
                    onClick={() => setSelectedStudent(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-4 text-center">
                      <img
                        src={
                          selectedStudent.user?.avatar ||
                          selectedStudent.avatar ||
                          "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                        }
                        alt="Avatar"
                        className="rounded-circle mb-3"
                        style={{
                          width: "150px",
                          height: "150px",
                          objectFit: "cover",
                        }}
                      />
                      <div>
                        <span className="badge bg-primary me-1">
                          {selectedStudent.user?.role || "-"}
                        </span>
                      </div>
                    </div>
                    <div className="col-md-8">
                      <div className="row g-3">
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">MSSV</label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.id}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Họ và tên
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.user?.fullname}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Email
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.user?.email}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Số điện thoại
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.user?.phone}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Chuyên ngành
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.major}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Chủ đề
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.topic}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Mục tiêu
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.goal}
                            readOnly
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    className="btn btn-secondary me-2"
                    onClick={() => setSelectedStudent(null)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default MatchingPageMentor;
