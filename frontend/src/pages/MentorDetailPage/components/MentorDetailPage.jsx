import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
export default function MentorDetailPage() {
  const { id } = useParams();
  const [mentor, setMentor] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMentorAndSchedules = async () => {
      try {
        const resMentor = await axios.get(
          `http://localhost:8080/api/mentor/${id}`
        );
        setMentor(resMentor.data.data);
      } catch (error) {
        console.error("Error fetching mentor detail or schedules:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMentorAndSchedules();
  }, [id]);

  if (loading) {
    return (
      <div className="container my-5 text-center">
        <div className="spinner-border text-success" role="status"></div>
        <p className="mt-3">Đang tải thông tin mentor...</p>
      </div>
    );
  }

  if (!mentor) {
    return (
      <div className="container my-5 text-center">
        <p className="text-danger">Không tìm thấy thông tin mentor.</p>
      </div>
    );
  }

  return (
    <div className="container my-5">
      <div className="card">
        <div className="card-body p-4">
          <div className="d-flex align-items-center mb-4">
            <img
              src={
                mentor.user.avatar ||
                "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
              }
              alt={mentor.user.fullname}
              className="rounded-circle me-4 shadow"
              style={{ width: 120, height: 120, objectFit: "cover" }}
            />
            <div>
              <h3 className="mb-1">{mentor.user.fullname}</h3>
              <p className="text-muted mb-1">{mentor.position || "N/A"}</p>
              <span className="badge bg-success rounded-pill">
                {mentor.degree || "Chưa cập nhật"}
              </span>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-md-6">
              <div className="p-3 bg-light rounded-3 h-100">
                <h6 className="text-uppercase text-muted small">
                  <i className="bi bi-mortarboard me-2"></i>Chuyên môn
                </h6>
                <p className="mb-0">{mentor.specialization || "N/A"}</p>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 bg-light rounded-3 h-100">
                <h6 className="text-uppercase text-muted small">
                  <i className="bi bi-briefcase me-2"></i>Kinh nghiệm
                </h6>
                <p className="mb-0">{mentor.experienceYears || 0} năm</p>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 bg-light rounded-3 h-100">
                <h6 className="text-uppercase text-muted small">
                  <i className="bi bi-mortarboard me-2"></i>Khoa
                </h6>
                <p className="mb-0">{mentor.department || "N/A"}</p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <h5>
              <i className="bi bi-card-text me-2"></i>Giới thiệu bản thân
            </h5>
            <p>{mentor.description || "Chưa có mô tả."}</p>
          </div>

          <div className="row g-3 mt-4">
            <div className="col-md-6">
              <div className="p-3 border rounded-3 h-100">
                <h6 className="text-success">
                  <i className="bi bi-bullseye me-2"></i>Mục tiêu
                </h6>
                <p className="mb-0">{mentor.goal || "Chưa cập nhật"}</p>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 border rounded-3 h-100">
                <h6 className="text-primary">
                  <i className="bi bi-bookmark-star me-2"></i>Chủ đề
                </h6>
                <p className="mb-0">{mentor.topic || "Chưa cập nhật"}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-light rounded-3">
            <h6 className="text-uppercase text-muted small">Liên hệ</h6>
            <p className="mb-1">
              <i className="fas fa-envelope" style={{ color: "#007BFF" }}></i>{" "}
              {mentor.user.email}
            </p>
            <p className="mb-0">
              <i className="fas fa-phone" style={{ color: "#FF4D4D" }}></i>{" "}
              {mentor.user.phone}
            </p>
          </div>

          <div className="mt-3 d-flex justify-content-end gap-2">
            <button
              className="btn btn-sm btn-success"
              onClick={() => navigate(`/booking?mentorId=${mentor.id}`)}
            >
              Đặt lịch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
