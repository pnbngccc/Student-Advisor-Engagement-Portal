import React, { useEffect, useState } from "react";
import axios from "axios";
import Hero from "../../../../components/Hero/Hero";
import mentorHero from "../../../../assets/image/mentor-hero.png";
import Pagination from "../../../../components/Pagination/Pagination";

function StudentManagement() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [note, setNote] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      const token = user?.token;
      const mentorUserId = user?.id;

      const res = await axios.get("http://localhost:8080/api/student", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const allStudents = res.data.data || [];

      const myStudents = allStudents.filter(
        (student) => String(student.mainMentor?.userId) === String(mentorUserId)
      );

      setStudents(myStudents);
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = (student) => {
    setSelectedStudent(student);
    setShowViewModal(true);
  };

  const handleNote = (student) => {
    setSelectedStudent(student);
    setShowNoteModal(true);
    setNote(student.mentor_note || "");
  };

  const handleSaveNote = async () => {
    if (!note.trim()) return alert("Vui lòng nhập ghi chú!");
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:8080/api/student/${selectedStudent.id}`,
        { mentor_note: note },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(" Đã lưu ghi chú!");
      setShowNoteModal(false);
      fetchStudents();
    } catch (error) {
      console.error("Error saving note:", error);
      alert(" Lỗi khi lưu ghi chú!");
    }
  };

  const filteredStudents = students.filter((student) => {
    const keyword = searchTerm.toLowerCase();
    return (
      student.user?.fullname?.toLowerCase().includes(keyword) ||
      student.id?.toLowerCase().includes(keyword)
    );
  });

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentStudents = filteredStudents.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <Hero
        title="Quản lý sinh viên cố vấn"
        subtitle="Theo dõi, ghi chú và đồng hành cùng sinh viên trong quá trình học tập và định hướng phát triển"
        background={mentorHero}
      />

      <div className="container my-4">
        <div className="filter-controls mb-3">
          {" "}
          <input
            type="text"
            className="form-control w-auto"
            placeholder="Tìm kiếm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="table-wrapper">
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-success text-center">
                <tr>
                  <th>MSSV</th>
                  <th>Avatar</th>
                  <th>Thông tin sinh viên</th>
                  <th>Chuyên ngành</th>
                  <th>Mục tiêu</th>
                  <th>Chủ đề</th>
                  <th>Ghi chú</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="text-center">
                {currentStudents.length > 0 ? (
                  currentStudents.map((student) => (
                    <tr key={student.id}>
                      <td>{student.id}</td>
                      <td>
                        <img
                          src={
                            student.user?.avatar ||
                            "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                          }
                          alt="avatar"
                          className="rounded-circle"
                          style={{ width: "40px", height: "40px" }}
                        />
                      </td>
                      <td className="text-start">
                        <div className="fw-semibold">
                          {student?.user?.fullname || "-"}
                        </div>
                        <small className="text-muted d-block">
                          Email: {student?.user?.email || "Không có email"}
                        </small>
                        <small className="text-muted d-block">
                          SĐT: {student?.user?.phone || "Không có SĐT"}
                        </small>
                      </td>
                      <td>{student.major}</td>
                      <td>{student.goal}</td>
                      <td>{student.topic}</td>
                      <td>{student.mentor_note}</td>
                      <td>
                        <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
                          <button
                            className="btn btn-sm btn-outline-success"
                            onClick={() => handleView(student)}
                          >
                            Xem
                          </button>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleNote(student)}
                          >
                            Ghi chú
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="11" className="text-muted py-3">
                      Không có sinh viên nào
                    </td>
                  </tr>
                )}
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

        {showViewModal && selectedStudent && (
          <div
            className="modal show d-block"
            tabIndex="-1"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">
                    Thông tin sinh viên: {selectedStudent.user?.fullname}
                  </h5>
                  <button
                    className="btn-close"
                    onClick={() => setShowViewModal(false)}
                  ></button>
                </div>
                <div className="modal-body">
                  <ul className="nav nav-tabs" id="studentTab" role="tablist">
                    <li className="nav-item" role="presentation">
                      <button
                        className="nav-link active text-success"
                        id="info-tab"
                        data-bs-toggle="tab"
                        data-bs-target="#info"
                        type="button"
                        role="tab"
                        aria-controls="info"
                        aria-selected="true"
                      >
                        Thông tin chung
                      </button>
                    </li>
                    <li className="nav-item" role="presentation">
                      <button
                        className="nav-link text-success"
                        id="study-tab"
                        data-bs-toggle="tab"
                        data-bs-target="#study"
                        type="button"
                        role="tab"
                        aria-controls="study"
                        aria-selected="false"
                      >
                        Tình hình học tập
                      </button>
                    </li>
                  </ul>

                  <div className="tab-content mt-3" id="studentTabContent">
                    <div
                      className="tab-pane fade show active"
                      id="info"
                      role="tabpanel"
                      aria-labelledby="info-tab"
                    >
                      <div className="row g-3">
                        <div className="col-md-4 text-center">
                          <img
                            src={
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
                        </div>

                        <div className="col-md-8">
                          <div className="row g-3">
                            <div className="col-md-12">
                              <label className="form-label fw-semibold">
                                Họ và tên
                              </label>
                              <input
                                type="text"
                                className="form-control"
                                value={selectedStudent.user?.fullname || "-"}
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
                                value={selectedStudent.user?.email || "-"}
                                readOnly
                              />
                            </div>
                            <div className="col-md-6">
                              <label className="form-label fw-semibold">
                                Username
                              </label>
                              <input
                                type="text"
                                className="form-control"
                                value={selectedStudent.user?.username || "-"}
                                readOnly
                              />
                            </div>
                            <div className="col-md-6">
                              <label className="form-label fw-semibold">
                                Số điện thoại
                              </label>
                              <input
                                type="text"
                                className="form-control"
                                value={selectedStudent.user?.phone || "-"}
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
                                value={selectedStudent.major || "-"}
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
                                value={selectedStudent.goal || "-"}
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
                                value={selectedStudent.topic || "-"}
                                readOnly
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      className="tab-pane fade"
                      id="study"
                      role="tabpanel"
                      aria-labelledby="study-tab"
                    >
                      <div className="p-3 border rounded bg-light">
                        <h6 className="fw-bold mb-3"> Tổng quan học tập</h6>

                        <div className="row g-3">
                          <div className="col-md-4">
                            <label className="form-label fw-semibold">
                              Điểm trung bình (GPA):
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              readOnly
                              value={selectedStudent.gpa ?? "-"}
                            />
                          </div>

                          <div className="col-md-4">
                            <label className="form-label fw-semibold">
                              Tín chỉ hoàn thành:
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              readOnly
                              value={
                                selectedStudent.credits_completed !== undefined
                                  ? `${selectedStudent.credits_completed} / ${
                                      selectedStudent.credits_total || 120
                                    }`
                                  : "-"
                              }
                            />
                          </div>

                          <div className="col-md-12">
                            <label className="form-label fw-semibold">
                              Lưu ý
                            </label>
                            <textarea
                              className="form-control"
                              rows="3"
                              readOnly
                              value={
                                selectedStudent.mentor_note ||
                                "Chưa có nhận xét."
                              }
                            ></textarea>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowViewModal(false)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

       
        {showNoteModal && selectedStudent && (
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header bg-success text-white">
                  <h5 className="modal-title">
                    Ghi chú cho {selectedStudent.user?.fullname}
                  </h5>
                  <button
                    className="btn-close"
                    onClick={() => setShowNoteModal(false)}
                  ></button>
                </div>
                <div className="modal-body">
                  <textarea
                    className="form-control"
                    rows="5"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nhập ghi chú hướng dẫn..."
                  ></textarea>
                </div>
                <div className="modal-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowNoteModal(false)}
                  >
                    Hủy
                  </button>
                  <button className="btn btn-success" onClick={handleSaveNote}>
                    Lưu ghi chú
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

export default StudentManagement;
