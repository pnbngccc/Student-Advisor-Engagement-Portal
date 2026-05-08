import React, { useState, useEffect } from "react";
import axios from "axios";
import Hero from "../../../components/Hero/Hero";
import mentorHero from "../../../assets/image/mentor-hero.png";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./MentorPage.css";
import AdvisorMatching from "../../../components/Matching/AdvisorMatching";
import { useNavigate } from "react-router-dom";
import Pagination from "../../../components/Pagination/Pagination";

export default function MentorPage() {
  const [mentors, setMentors] = useState([]);
  const [connections, setConnections] = useState([]);
  const [student, setStudent] = useState(null);
  const [filters, setFilters] = useState({
    specialization: "",
    search: "",
  });
  const [showMatchingModal, setShowMatchingModal] = useState(false);
  const navigate = useNavigate();

  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 6;
  const [schedulesMap, setSchedulesMap] = useState({});

  const [availableDates, setAvailableDates] = useState([]);

  useEffect(() => {
    const datesSet = new Set();
    Object.values(schedulesMap).forEach((schedules) => {
      schedules.forEach((s) => datesSet.add(s.date.slice(0, 10)));
    });
    setAvailableDates([...datesSet].sort());
  }, [schedulesMap]);

  const fetchStudent = async () => {
    try {
      const token = localStorage.getItem("token");
      const user = JSON.parse(localStorage.getItem("user"));

      if (!user?.id) {
        console.error("Không tìm thấy userId trong localStorage");
        return;
      }

      const res = await axios.get(
        `http://localhost:8080/api/student/${user.id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.success) {
        setStudent(res.data.data);
        console.log(" Student info:", res.data.data);
      } else {
        console.error("Không thể lấy thông tin sinh viên:", res.data.message);
      }
    } catch (error) {
      console.error("Error fetching student info:", error);
    }
  };

  const fetchMentors = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.get("http://localhost:8080/api/mentor", {
        params: { search: filters.search },
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        console.log("Mentor list:", response.data.data);
        setMentors(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching mentors:", error);
    }
  };

  const fetchConnections = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/connection", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setConnections(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching connections:", err);
    }
  };
  useEffect(() => {
    const fetchMentorSchedules = async () => {
      const newSchedulesMap = {};
      await Promise.all(
        mentors.map(async (m) => {
          try {
            const res = await axios.get(
              `http://localhost:8080/api/schedule/${m.id}`
            );
            if (res.data.success) {
              newSchedulesMap[m.id] = res.data.data.filter(
                (s) => s.status === "available"
              );
            } else {
              newSchedulesMap[m.id] = [];
            }
          } catch (err) {
            console.error(`Error fetching schedule for mentor ${m.id}:`, err);
            newSchedulesMap[m.id] = [];
          }
        })
      );
      setSchedulesMap(newSchedulesMap);
    };

    if (mentors.length > 0) {
      fetchMentorSchedules();
    }
  }, [mentors]);

  useEffect(() => {
    fetchMentors();
  }, [filters.search]);

  useEffect(() => {
    fetchConnections();
    fetchStudent();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters.search, filters.specialization]);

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

  const handleChange = (field, value) =>
    setFilters({ ...filters, [field]: value });

  const byAvailableSlots = (m) => {
    const schedules = schedulesMap[m.id] || [];

    if (!filters.date) return true;

    return schedules.some((s) => {
      const scheduleDate = s.date.slice(0, 10);
      return filters.date === scheduleDate;
    });
  };

  const filteredMentors = mentors
    .filter((m) => m.user)
    .filter((m) => {
      const bySpecialization = filters.specialization
        ? m.specialization
            ?.toLowerCase()
            .includes(filters.specialization.toLowerCase())
        : true;
      const bySearch = filters.search
        ? m.user.fullname.toLowerCase().includes(filters.search.toLowerCase())
        : true;

      return bySpecialization && bySearch && byAvailableSlots(m);
    });
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentMentors = filteredMentors.slice(
    indexOfFirstRecord,
    indexOfLastRecord
  );
  const totalPages = Math.ceil(filteredMentors.length / recordsPerPage);

  const getConnection = (mentorId) =>
    connections.find((c) => c.mentorId === mentorId) || null;

  return (
    <>
      <Hero
        title="Kết nối với cố vấn"
        subtitle="Chọn cố vấn phù hợp để được hỗ trợ học tập và định hướng tương lai"
        background={mentorHero}
      />

      <div className="container my-4 min-vh-100">
        <nav aria-label="breadcrumb" className="mb-3">
          <ol className="breadcrumb bg-transparent p-0">
            <li className="breadcrumb-item">
              <a href="/">Trang chủ</a>
            </li>
            <li className="breadcrumb-item active" aria-current="page">
              Cố vấn
            </li>
          </ol>
        </nav>

        <div className="mentor-page-controls">
          <div className="flex-grow-1">
            <input
              type="text"
              className="form-control"
              placeholder="Tìm tên cố vấn..."
              value={filters.search}
              onChange={(e) => handleChange("search", e.target.value)}
            />
          </div>

          <div>
            <select
              className="form-select"
              value={filters.specialization}
              onChange={(e) => handleChange("specialization", e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="CNTT">CNTT</option>
              <option value="Kinh tế">Kinh tế</option>
              <option value="Ngoại ngữ">Ngoại ngữ</option>
            </select>
          </div>

          <div className="d-flex flex-wrap gap-2 align-items-center">
            <select
              className="form-select"
              value={filters.date}
              onChange={(e) => handleChange("date", e.target.value)}
            >
              <option value="">Tất cả ngày</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {new Date(d).toLocaleDateString("vi-VN", {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-outline-secondary rounded-pill"
            onClick={() => setShowMatchingModal(true)}
          >
            ⚡ Gợi ý cố vấn
          </button>
        </div>

        <div className="row g-3">
          {currentMentors.map((m) => {
            const connection = getConnection(m.id);
            const status = connection?.status;
            const isSystemMentor = student?.mainMentorId === m.id;

            return (
              <div className="col-md-6 col-lg-4" key={m.id}>
                <div className="card h-100 border-light shadow-sm rounded-3">
                  <div className="card-body">
                    <div className="d-flex align-items-center">
                      <img
                        src={
                          m.user?.avatar ||
                          "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                        }
                        alt={m.user?.fullname}
                        className="rounded-circle me-3"
                        style={{ width: 60, height: 60, objectFit: "cover" }}
                      />
                      <div>
                        <h6 className="mb-0">{m.user?.fullname}</h6>
                        <small className="text-muted">{m.position}</small>

                        <div className="mt-1">
                          {m.rating ? (
                            <div className="d-flex align-items-center bg-light border rounded px-2 py-1 d-inline-flex">
                             
                              <i
                                className="bi bi-star-fill text-warning"
                                style={{ fontSize: "13px" }}
                              ></i>

                            
                              <span
                                className="fw-bold text-dark ms-2"
                                style={{ fontSize: "14px" }}
                              >
                                {m.rating}
                              </span>

                             
                              <span
                                className="text-secondary ms-1"
                                style={{ fontSize: "12px" }}
                              >
                                / 5
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted small fst-italic">
                              Chưa có đánh giá
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="badge bg-light text-dark rounded-pill me-1">
                      Chuyên môn: {m.specialization || "N/A"}
                    </span>
                    <span className="badge bg-light text-dark rounded-pill me-1">
                      Học vị: {m.degree || "N/A"}
                    </span>

                    <div className="mt-3 pb-2">
                      <hr />
                      <div className="mt-2">
                        <small className="mb-2 d-flex text-muted">
                          Lịch trống
                        </small>

                        {(schedulesMap[m.id]?.length || 0) > 0 ? (
                          <div className="schedule-container elegant-scroll">
                            {schedulesMap[m.id]
                              .sort(
                                (a, b) =>
                                  new Date(a.start_time) -
                                  new Date(b.start_time)
                              )
                              .map((s) => {
                                const dateObj = new Date(s.date);
                                const day = dateObj
                                  .getDate()
                                  .toString()
                                  .padStart(2, "0");
                                const month = (dateObj.getMonth() + 1)
                                  .toString()
                                  .padStart(2, "0");
                                const weekday = dateObj.toLocaleDateString(
                                  "vi-VN",
                                  {
                                    weekday: "short",
                                  }
                                );

                                const start = new Date(
                                  s.start_time
                                ).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                });
                                const end = new Date(
                                  s.end_time
                                ).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                });

                                return (
                                  <div
                                    key={s.id}
                                    className="schedule-box-small shadow-sm"
                                  >
                                    <div className="date fw-bold">
                                      {day}/{month}
                                    </div>
                                    <div className="weekday">{weekday}</div>
                                    <div className="time-range">
                                      {start} - {end}
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        ) : (
                          <p className="text-muted mb-0">
                            Hiện chưa có lịch trống nào.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="card-footer bg-white border-top">
                    <div className="d-grid">
                      {status === "accepted" ? (
                        <>
                          <div className="btn btn-success rounded-pill mb-2 disabled">
                            Đã kết nối với {m.user?.fullname.split(" ").pop()}
                          </div>

                          <button
                            className="btn btn-success rounded-pill mb-2"
                            onClick={() =>
                              navigate(`/booking?mentorId=${m.id}`)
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
                              m.id,
                              m.user.fullname.split(" ").pop()
                            )
                          }
                        >
                          Kết nối với {m.user?.fullname.split(" ").pop()}
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-outline-secondary rounded-pill w-100"
                        onClick={() => navigate(`/mentor-page/${m.id}`)}
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredMentors.length === 0 && (
            <div className="col-12 text-center text-muted">
              Không tìm thấy mentor phù hợp
            </div>
          )}
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </div>

      {showMatchingModal && (
        <AdvisorMatching onClose={() => setShowMatchingModal(false)} />
      )}
    </>
  );
}
