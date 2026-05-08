import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import Hero from "../../../components/Hero/Hero";
import mentorHero from "../../../assets/image/mentor-hero.png";

export default function FeedbackDetailPage() {
  const { id } = useParams();
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterType, setFilterType] = useState("all");

  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [formData, setFormData] = useState({ note: "", rating: "" });
  const [editingFeedback, setEditingFeedback] = useState(null);

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:8080/api/feedback/history/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.success) {
        const list = res.data.data.filter(
          (fb) => fb.type === "student_to_mentor"
        );
        setFeedbacks(list);
      }
    } catch (err) {
      console.error("Lỗi khi tải feedback:", err);
      alert("Không thể tải danh sách phản hồi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [id]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => setFormData({ note: "", rating: "" });

  const handleUpdateFeedback = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `http://localhost:8080/api/feedback/${editingFeedback.id}`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        alert("Cập nhật đánh giá thành công!");
        setEditingFeedback(null);
        resetForm();
        await fetchFeedbacks();
      }
    } catch (err) {
      console.error("Lỗi khi cập nhật feedback:", err);
      alert("Không thể cập nhật đánh giá.");
    }
  };

  const getMentorInfo = (fb) => {
    const directUser = fb.mentor?.user;
    const connectionUser = fb.appointment?.connection?.mentor?.user;
    const fullname =
      directUser?.fullname || connectionUser?.fullname || "Không rõ";
    const avatar = connectionUser?.avatar || directUser?.avatar || null;
    return { fullname, avatar };
  };

  const filteredFeedbacks = feedbacks
    .filter((fb) => {
      const mentorInfo = getMentorInfo(fb);
      const matchName = mentorInfo.fullname
        ?.toLowerCase()
        .includes(search.toLowerCase().trim());

      let matchType = true;
      if (filterType === "1-1") {
        matchType = fb.participantId === null;
      } else if (filterType === "session") {
        matchType = fb.participantId !== null;
      }

      return matchName && matchType;
    })
    .sort((a, b) =>
      sortOrder === "desc"
        ? new Date(b.createdAt) - new Date(a.createdAt)
        : new Date(a.createdAt) - new Date(b.createdAt)
    );

  return (
    <>
      <Hero
        title="Lịch sử đánh giá"
        subtitle="Sinh viên xem lại các đánh giá kết quả cố vấn học tập để tổng kết quá trình đồng hành cùng cố vấn"
        background={mentorHero}
      />

      <div className="container py-4 min-vh-100">
        <div className="filter-controls mb-3 d-flex flex-wrap gap-2">
          <input
            type="text"
            className="form-control"
            style={{ width: "220px" }}
            placeholder="Tìm theo tên cố vấn..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="form-select"
            style={{ width: "180px" }}
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">Tất cả loại lịch</option>
            <option value="1-1">Tư vấn 1-1</option>
            <option value="session">Buổi cố vấn</option>
          </select>

          <select
            className="form-select"
            style={{ width: "160px" }}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="desc">Mới nhất</option>
            <option value="asc">Cũ nhất</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center my-5">
            <div>Đang tải dữ liệu...</div>
          </div>
        ) : filteredFeedbacks.length === 0 ? (
          <div className="text-center text-muted mt-5">
            Không tìm thấy đánh giá nào phù hợp.
          </div>
        ) : (
          <div className="row g-3">
            {filteredFeedbacks.map((fb) => {
              const mentorInfo = getMentorInfo(fb);
              const isOneOnOne = fb.participantId === null;

              return (
                <div className="col-md-6 col-lg-4" key={fb.id}>
                  <div
                    className="p-3 mb-3 shadow-sm border rounded-3 bg-white h-100"
                    style={{ minHeight: "180px" }}
                  >
                    <div
                      className="d-flex align-items-start justify-content-between mb-2"
                      style={{ width: "100%" }}
                    >
                      <div className="d-flex align-items-center flex-grow-1">
                        <img
                          src={
                            mentorInfo.avatar ||
                            "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSiuPA-6FxBP6qL8xYtvJ88b-bvMXSYFhFxgQ&s"
                          }
                          alt="avatar"
                          style={{
                            width: 45,
                            height: 45,
                            borderRadius: "50%",
                            objectFit: "cover",
                            marginRight: 10,
                          }}
                        />
                        <div>
                          <div className="d-flex align-items-center mb-0 small">
                            <strong className="me-2 mb-0">
                              {mentorInfo.fullname}
                            </strong>
                          </div>

                          <div
                            className="text-muted small d-flex align-items-center"
                            style={{ whiteSpace: "nowrap" }}
                          >
                            <i className="bi bi-clock me-1"></i>
                            {new Date(fb.createdAt).toLocaleString("vi-VN")}
                          </div>

                          <div className="my-1">
                            {isOneOnOne ? (
                              <span
                                className="badge bg-primary bg-opacity-10 text-primary border border-primary rounded-pill"
                                style={{ fontSize: "0.7rem" }}
                              >
                                <i className="bi bi-person-video me-1"></i> Tư
                                vấn 1-1
                              </span>
                            ) : (
                              <span
                                className="badge bg-success bg-opacity-10 text-success border border-success rounded-pill"
                                style={{ fontSize: "0.7rem" }}
                              >
                                <i className="bi bi-people-fill me-1"></i> Buổi
                                cố vấn
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        className="btn btn-sm btn-outline-primary ms-2"
                        onClick={() => {
                          setEditingFeedback(fb);
                          setFormData({
                            note: fb.note || "",
                            rating: fb.rating || "",
                          });
                        }}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                    </div>

                    <div className="border-top pt-2 mt-2">
                      <span className="text-muted small d-block mb-2">
                        <strong>Chủ đề:</strong>{" "}
                        {fb.appointment?.topic || "Không có chủ đề"}
                      </span>

                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <p className="small text-muted mb-0 d-flex align-items-center">
                          <i className="bi bi-chat-dots me-1"></i> Nhận xét
                        </p>
                        <p className="mb-0 small d-flex align-items-center">
                          <strong>Đánh giá:</strong>
                          {fb.rating ?? "Chưa đánh giá"}
                          <i className="bi bi-star-fill text-warning ms-1"></i>
                        </p>
                      </div>

                      <p className="border rounded p-2 bg-light small mb-0">
                        {fb.note || "Không có"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editingFeedback && (
        <div
          className="modal fade show"
          style={{ display: "block", background: "rgba(0,0,0,0.4)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow-lg border-0 rounded-4">
              <div className="modal-header bg-success text-white rounded-top-4">
                <h5 className="modal-title">
                  <i className="bi bi-pencil-square me-2"></i> Cập nhật đánh giá
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEditingFeedback(null)}
                ></button>
              </div>

              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Nhận xét</label>
                  <textarea
                    name="note"
                    className="form-control"
                    rows="3"
                    value={formData.note}
                    onChange={handleChange}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Đánh giá (1-5)</label>
                  <input
                    type="number"
                    name="rating"
                    className="form-control"
                    min="1"
                    max="5"
                    value={formData.rating}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingFeedback(null);
                    resetForm();
                  }}
                >
                  Hủy
                </button>
                <button
                  className="btn btn-success"
                  onClick={handleUpdateFeedback}
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
