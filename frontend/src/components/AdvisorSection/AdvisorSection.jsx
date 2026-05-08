import React, { useState, useEffect } from "react";
import axios from "axios";
import "./Advisors.css";
import { useNavigate } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

export default function AdvisorsSection() {
  const [advisors, setAdvisors] = useState([]);
  const [connections, setConnections] = useState([]);
  const [student, setStudent] = useState(null);
  const navigate = useNavigate();

  const fetchStudent = async () => {
    try {
      const token = localStorage.getItem("token");
      const user = JSON.parse(localStorage.getItem("user"));

      if (!user?.id) return;

      const res = await axios.get(
        `http://localhost:8080/api/student/${user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) setStudent(res.data.data);
    } catch (error) {
      console.error("Error fetching student info:", error);
    }
  };

  const fetchAdvisors = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/mentor", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) setAdvisors(res.data.data);
    } catch (error) {
      console.error("Error fetching advisors:", error);
    }
  };

  const fetchConnections = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/connection", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) setConnections(res.data.data);
    } catch (error) {
      console.error("Error fetching connections:", error);
    }
  };

  useEffect(() => {
    fetchStudent();
    fetchAdvisors();
    fetchConnections();
  }, []);

  const approvedAdvisors = advisors;

  const getConnection = (mentorId) =>
    connections.find((c) => c.mentorId === mentorId) || null;

  const handleRequestConnection = async (mentorId, mentorName) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        "http://localhost:8080/api/connection",
        { mentorId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        alert(`Đã gửi yêu cầu kết nối đến ${mentorName}`);
        fetchConnections();
      } else {
        alert(res.data.message || "Không thể gửi yêu cầu");
      }
    } catch (err) {
      console.error("Lỗi gửi kết nối:", err);
      alert("Có lỗi xảy ra khi gửi yêu cầu");
    }
  };

  const handleCancelConnection = async (connectionId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `http://localhost:8080/api/connection/${connectionId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        alert("Đã hủy kết nối");
        fetchConnections();
      } else {
        alert(res.data.message || "Không thể hủy kết nối");
      }
    } catch (err) {
      console.error("Lỗi hủy kết nối:", err);
      alert("Có lỗi xảy ra khi hủy kết nối");
    }
  };

  return (
    <section id="advisors" className="py-5 bg-light">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
          <h2 className="fw-bold m-0">Cố vấn nổi bật</h2>
          <div className="text-center mt-3">
            <button
              className="btn btn-success rounded-pill btn-sm px-3 py-1"
              onClick={() => navigate("/mentor-page")}
            >
              Xem chi tiết
            </button>
          </div>
        </div>

        <Swiper
          modules={[Navigation, Pagination]}
          spaceBetween={20}
          slidesPerView={3}
          navigation
          pagination={{ clickable: true }}
          breakpoints={{
            320: { slidesPerView: 1 },
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
          }}
        >
          {approvedAdvisors.map((advisor) => {
            const connection = getConnection(advisor.id);
            const status = connection?.status;
            const isSystemMentor = student?.mainMentorId === advisor.id;

            return (
              <SwiperSlide key={advisor.id}>
                <div className="card h-100 border-light shadow-sm rounded-3">
                  <div className="card-body">
                    <div className="d-flex align-items-center">
                      <img
                        src={
                          advisor.user?.avatar ||
                          "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                        }
                        alt={advisor.user?.fullname || "Cố vấn"}
                        className="rounded-circle me-3"
                        style={{ width: 60, height: 60, objectFit: "cover" }}
                      />
                      <div>
                        <h6 className="mb-1 fw-semibold">
                          {advisor.user?.fullname}
                        </h6>
                        <div className="small text-muted">
                          {advisor.position}
                        </div>
                      </div>
                    </div>

                    <span className="badge bg-light text-dark rounded-pill me-1">
                      Chuyên môn: {advisor.specialization || "N/A"}
                    </span>

                    <span className="badge bg-light text-dark rounded-pill me-1">
                      Học vị: {advisor.degree || "N/A"}
                    </span>

                  </div>

                  <div className="card-footer bg-white border-top">
                    <div className="d-grid">
                      {status === "accepted" || isSystemMentor ? (
                        <>
                          <div className="btn btn-success rounded-pill mb-2 disabled">
                            Đã kết nối với{" "}
                            {advisor.user?.fullname?.split(" ").pop() ||
                              "Cố vấn"}
                          </div>
                          <button
                            className="btn btn-success rounded-pill mb-2"
                            onClick={() =>
                              navigate(`/booking?mentorId=${advisor.id}`)
                            }
                          >
                            Hẹn lịch tư vấn
                          </button>

                          {!isSystemMentor && status === "accepted" && (
                            <button
                              className="btn btn-outline-danger rounded-pill mb-2"
                              onClick={() =>
                                handleCancelConnection(connection.id)
                              }
                            >
                              ❌ Hủy kết nối
                            </button>
                          )}
                        </>
                      ) : status === "pending" ? (
                        <>
                          <div className="btn btn-warning rounded-pill mb-2 disabled">
                            ⏳ Đang chờ kết nối...
                          </div>
                          <button
                            className="btn btn-outline-danger rounded-pill mb-2"
                            onClick={() =>
                              handleCancelConnection(connection.id)
                            }
                          >
                            ❌ Hủy yêu cầu
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn btn-success rounded-pill mb-2"
                          onClick={() =>
                            handleRequestConnection(
                              advisor.id,
                              advisor.user?.fullname?.split(" ").pop() ||
                                "Cố vấn"
                            )
                          }
                        >
                          Kết nối với{" "}
                          {advisor.user?.fullname?.split(" ").pop() || "Cố vấn"}
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-outline-secondary rounded-pill w-100"
                        onClick={() => navigate(`/mentor-page/${advisor.id}`)}
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            );
          })}

          {approvedAdvisors.length === 0 && (
            <SwiperSlide>
              <div className="alert alert-success">Không có cố vấn nào.</div>
            </SwiperSlide>
          )}
        </Swiper>
      </div>
    </section>
  );
}
