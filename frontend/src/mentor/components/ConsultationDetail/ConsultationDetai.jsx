import React, { useState, useEffect } from "react";
import axios from "axios";

const ConsultationDetailModal = ({ appointment, onClose }) => {
  const [activeTab, setActiveTab] = useState("summary");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [academicInfo, setAcademicInfo] = useState(null);

  useEffect(() => {
    if (appointment) {
      setErrorMsg("");
      fetchDetailData();
    }
  }, [appointment]);

  const fetchDetailData = async () => {
    setLoading(true);

    try {
      const studentId =
        appointment.connection?.studentId ||
        appointment.student?.id ||
        appointment.studentId;

      if (!studentId) {
        setErrorMsg("Dữ liệu cuộc hẹn bị thiếu thông tin sinh viên.");
        return;
      }

      const response = await axios.get(
        `http://localhost:8080/api/student/${studentId}`
      );

      if (response.data.success) {
        const s = response.data.data;

        setAcademicInfo({
          gpa: s.gpa,
          accumulatedCredits: s.credits_completed,
          totalCredits: s.credits_total,
          creditsLeft: s.credits_total - s.credits_completed,
          major: s.major,
          goal: s.goal || "Chưa cập nhật mục tiêu",
          warningSubjects: [],
        });
      } else {
        setErrorMsg("Không thể lấy dữ liệu sinh viên từ hệ thống.");
      }
    } catch (error) {
      setErrorMsg("Lỗi kết nối đến server: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!appointment) return null;

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content">
          <div className="modal-header bg-success text-white">
            <h5 className="modal-title">
              Lịch sử tư vấn – {appointment.student?.user?.fullname}
            </h5>
            <button className="btn-close btn-close-white" onClick={onClose} />
          </div>

          <div className="modal-body">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success"></div>
              </div>
            ) : (
              <>
                <ul className="nav nav-tabs mb-3">
                  <li className="nav-item">
                    <button
                      className={`nav-link ${
                        activeTab === "summary"
                          ? "active fw-bold text-success"
                          : "text-secondary"
                      }`}
                      onClick={() => setActiveTab("summary")}
                    >
                      <i className="bi bi-file-text me-2"></i>Tóm tắt buổi tư
                      vấn
                    </button>
                  </li>

                  <li className="nav-item">
                    <button
                      className={`nav-link ${
                        activeTab === "academic"
                          ? "active fw-bold text-success"
                          : "text-secondary"
                      }`}
                      onClick={() => setActiveTab("academic")}
                    >
                      <i className="bi bi-journal-bookmark me-2"></i>Thông tin
                      học vụ
                    </button>
                  </li>
                </ul>

                {activeTab === "summary" && (
                  <div className="p-3 bg-light border rounded">
                    <h6 className="fw-bold mb-2">Chủ đề tư vấn</h6>
                    <p>{appointment.topic || "Chưa ghi nhận"}</p>

                    <h6 className="fw-bold mt-3 mb-2">
                      Vấn đề sinh viên gặp phải
                    </h6>
                    <p>{appointment.issueStudent || "Chưa ghi nhận"}</p>

                    <h6 className="fw-bold mt-3 mb-2">
                      Nội dung buổi hẹn và hướng đề xuất
                    </h6>
                    <p>{appointment.summary || "Chưa ghi nhận"}</p>
                  </div>
                )}

                {activeTab === "academic" && academicInfo && (
                  <div className="p-2">
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <div className="card border-success h-100">
                          <div className="card-header bg-success text-white fw-bold">
                            Kết quả học tập
                          </div>
                          <div className="card-body text-center">
                            <h3 className="fw-bold text-success display-4">
                              {academicInfo.gpa}
                            </h3>
                            <span className="text-muted">GPA Tích lũy</span>
                          </div>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="card border-info h-100">
                          <div className="card-header bg-info text-white fw-bold">
                            Tiến độ tín chỉ
                          </div>
                          <div className="card-body">
                            <div className="d-flex justify-content-between mb-2">
                              <span>Đã hoàn thành:</span>
                              <span className="fw-bold">
                                {academicInfo.accumulatedCredits} /{" "}
                                {academicInfo.totalCredits}
                              </span>
                            </div>

                            <div
                              className="progress"
                              style={{ height: "20px" }}
                            >
                              <div
                                className="progress-bar bg-info"
                                role="progressbar"
                                style={{
                                  width: `${
                                    (academicInfo.accumulatedCredits /
                                      academicInfo.totalCredits) *
                                    100
                                  }%`,
                                }}
                              >
                                {Math.round(
                                  (academicInfo.accumulatedCredits /
                                    academicInfo.totalCredits) *
                                    100
                                )}
                                %
                              </div>
                            </div>

                            <small className="text-muted mt-2 d-block">
                              Còn lại: {academicInfo.creditsLeft} tín chỉ
                            </small>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="card bg-light border-0">
                      <div className="card-body">
                        <h6 className="fw-bold mb-2 text-primary">
                          <i className="bi bi-flag-fill me-2"></i>Mục tiêu đề ra
                        </h6>
                        <p className="mb-0 fst-italic">{academicInfo.goal}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConsultationDetailModal;
