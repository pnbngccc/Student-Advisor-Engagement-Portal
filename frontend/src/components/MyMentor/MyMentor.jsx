import "./MyMentor.css";
import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { UserContext } from "../../utils/Context";
import { useNavigate } from "react-router-dom";

export default function MyMentor() {
  const { currentUser } = useContext(UserContext);
  const [advisor, setAdvisor] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdvisor = async () => {
      try {
        const res = await axios.get(
          `http://localhost:8080/api/student/${currentUser.id}`,
          {
            headers: { Authorization: `Bearer ${currentUser.token}` },
          }
        );

        setAdvisor(res.data.data?.mainMentor || null);
      } catch (error) {
        console.error("Lỗi khi lấy thông tin CVHT:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdvisor();
  }, [currentUser]);

  return (
    <section id="advisor" className="py-5 bg-light">
      <div className="container">
        <h3 className="fw-bold mb-4">Cố vấn học tập của bạn</h3>

        <div className="card border-0 shadow-sm rounded-4 p-4 advisor-card">
          {loading ? (
            <div className="text-center py-4">
              <div className="spinner-border text-success" role="status"></div>
              <p className="mt-2 mb-0">Đang tải thông tin cố vấn học tập...</p>
            </div>
          ) : !advisor ? (
            <div className="text-center py-4">
              <h5 className="text-muted fw-semibold">
                Bạn chưa được phân công cố vấn học tập.
              </h5>
            </div>
          ) : (
            <div className="row align-items-center">
              <div className="col-md-3 text-center mb-3 mb-md-0">
                <img
                  src={
                    advisor?.user?.avatar ||
                    "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                  }
                  className="rounded-circle shadow-sm border border-3 border-white"
                  style={{
                    width: "120px",
                    height: "120px",
                    objectFit: "cover",
                  }}
                />
              </div>

              <div className="col-md-6">
                <h5 className="fw-bold mb-1">
                  {advisor?.user?.fullname || "Chưa cập nhật tên"}
                </h5>
                <p className="mb-1 text-muted">
                  <i className="bi bi-mortarboard-fill me-2 text-success"></i>
                  {advisor?.specialization || "Chuyên môn chưa cập nhật"}
                </p>
                <p className="mb-1 text-muted">
                  <i className="bi bi-building me-2 text-success"></i>
                  {advisor?.department || "Khoa chưa cập nhật"}
                </p>
                <p className="mb-1 text-muted">
                  <i className="bi bi-envelope-fill me-2 text-success"></i>
                  {advisor?.user?.email || "Không có email"}
                </p>
                <p className="mb-1 text-muted">
                  <i className="bi bi-telephone-fill me-2 text-success"></i>
                  {advisor?.user?.phone || "Không có số điện thoại"}
                </p>
              </div>

              <div className="col-md-3 text-center d-flex flex-column align-items-center gap-2">
                <button
                  className="btn btn-sm btn-outline-success rounded-pill w-100"
                  onClick={() =>
                    navigate("/ib-chat", {
                      state: { receiverId: advisor.user.id },
                    })
                  }
                >
                  <i className="bi bi-chat-dots-fill me-2"></i>Liên hệ cố vấn
                </button>

                <button
                  className="btn btn-sm btn-outline-secondary rounded-pill w-100"
                  onClick={() => navigate(`/mentor-page/${advisor.id}`)}
                >
                  {" "}
                  <i className="bi bi-person-lines-fill me-2"></i>Xem chi tiết
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
