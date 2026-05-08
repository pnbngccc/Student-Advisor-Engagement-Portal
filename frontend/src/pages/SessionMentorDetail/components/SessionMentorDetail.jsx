import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import mentorHero from "../../../assets/image/mentor-hero.png";
import Hero from "../../../components/Hero/Hero";
import Pagination from "../../../components/Pagination/Pagination";
import "../../../layout.css";

function SessionMentorDetail() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get(
          "http://localhost:8080/api/appointmentparticipant",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        console.log("Fetched history:", res.data);
        console.log("Sample session data:", res.data.participants[0]);

        setSessions(res.data.participants || []);
      } catch (err) {
        console.error("Error fetching sessions:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredSessions =
    filterStatus === "all"
      ? sessions
      : sessions.filter((s) => s.participantStatus === filterStatus);

  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentSessions = filteredSessions.slice(indexOfFirst, indexOfLast);

  const totalPages = Math.ceil(filteredSessions.length / itemsPerPage);
  if (loading) return <div className="p-4">Đang tải dữ liệu...</div>;
  const translateEvaluation = (evaluation) => {
    switch (evaluation) {
      case "good":
        return "Tốt";
      case "excellent":
        return "Xuất sắc";
      case "average":
        return "Trung bình";
      case "poor":
        return "Kém";
      default:
        return evaluation;
    }
  };

  return (
    <>
      <Hero
        title="Bảng Theo Dõi Buổi Cố Vấn"
        subtitle="Xem lại các buổi cố vấn đã tham gia, ghi chú và phản hồi từ cố vấn"
        background={mentorHero}
      />
      <div className="container my-4 min-vh-100">
        <div className="filter-controls mb-3">
          <select
            className="form-select w-auto"
            style={{ width: "200px" }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="pending">Không tham gia</option>
          </select>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="text-center text-muted mt-5">
            Không có buổi cố vấn nào phù hợp.
          </div>
        ) : (
          <div className="table-wrapper">
            <div className="table-responsive">
              <table className="table table-hover align-middle text-center">
                <thead className="table-success">
                  <tr className="text-center">
                    <th>STT</th>
                    <th>Cố vấn</th>
                    <th>Chủ đề</th>
                    <th>Ngày giờ</th>
                    <th>Trạng thái</th>
                    <th>Ghi chú</th>
                    <th>Đánh giá từ CVHT dành cho bạn</th>
                    <th>Tóm tắt buổi cố vấn </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {currentSessions.map((p, index) => {
                    const appt = p.appointment || {};
                    const feedbacks = appt.feedbacks || [];

                    const isPending =
                      p.status === "pending" || appt.status === "pending";

                    return (
                      <tr
                        key={`${p.id || p.appointmentId}-${index}`}
                        className="text-center"
                      >
                        <td>{index + 1 + (currentPage - 1) * itemsPerPage}</td>

                        <td>{appt.creator?.fullname || "—"}</td>

                        <td>{appt.topic || "—"}</td>

                        <td>
                          {new Date(appt.appointment_time).toLocaleString(
                            "vi-VN",
                            {
                              timeZone: "Asia/Ho_Chi_Minh",
                              hour12: false,
                            }
                          )}
                        </td>

                        <td>
                          <span
                            className={`badge px-2 py-1 ${
                              p.status === "confirmed"
                                ? "bg-success text-white"
                                : p.status === "pending"
                                ? "bg-danger text-white"
                                : "bg-secondary"
                            }`}
                            style={{ fontSize: "0.8rem" }}
                          >
                            {p.status === "confirmed"
                              ? "Đã xác nhận tham gia"
                              : p.status === "pending"
                              ? "Không tham gia"
                              : "Không xác định"}
                          </span>
                          <small className="text-muted d-block mt-1">
                            {appt.status === "completed"
                              ? "Buổi cố vấn đã hoàn thành"
                              : appt.status === "confirmed"
                              ? "Buổi cố vấn đã được xác nhận"
                              : appt.status === "missed"
                              ? "Buổi cố vấn đã bị lỡ hẹn"
                              : appt.status === "in_progress"
                              ? "Buổi cố vấn đang diễn ra"
                              : appt.status === "cancelled"
                              ? "Buổi cố vấn đã bị hủy"
                              : appt.status === "rejected"
                              ? "Yêu cầu cố vấn bị từ chối"
                              : appt.status === "pending"
                              ? "Đang chờ xác nhận"
                              : appt.status === "cancel_pending"
                              ? "Đang chờ xử lý hủy"
                              : "—"}
                          </small>
                        </td>

                        <td>{appt.note || "—"}</td>

                        <td>
                          {feedbacks.length > 0
                            ? (() => {
                                const myFeedback = feedbacks.find(
                                  (fb) => fb.participantId === p.id
                                );
                                return myFeedback ? (
                                  <div>
                                    Ghi chú: {myFeedback.note || "—"} <br />
                                    Nhận xét:{" "}
                                    {translateEvaluation(
                                      myFeedback.evaluation
                                    ) || "—"}
                                  </div>
                                ) : (
                                  "—"
                                );
                              })()
                            : "—"}
                        </td>
                        <td>
                          {appt.status === "completed" && (
                            <small className="text-muted d-block">
                              <strong>Nội dung:</strong>{" "}
                              {appt.summary || "Chưa có tóm tắt"}
                            </small>
                          )}
                        </td>

                        <td>
                          <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
                            {!isPending &&
                              appt.status === "completed" &&
                              (() => {
                                return (
                                  <span>
                                    <button
                                      className="btn btn-sm btn-outline-secondary mt-2"
                                      onClick={() =>
                                        navigate(`/rating/${appt.id}`)
                                      }
                                    >
                                      <i className="bi bi-star-fill me-1"></i>
                                    </button>
                                  </span>
                                );
                              })()}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
        )}
      </div>
    </>
  );
}

export default SessionMentorDetail;
