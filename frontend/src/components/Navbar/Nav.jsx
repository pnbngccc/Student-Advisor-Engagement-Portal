import React, { useContext, useEffect, useState } from "react";
import { UserContext } from "../../utils/Context";
import axios from "axios";
import "./Nav.css";
import { Link, useNavigate } from "react-router-dom";
import { socket } from "../../utils/socket";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
function Navbar() {
  const { currentUser, setCurrentUser } = useContext(UserContext);
  const isLoggedIn = !!currentUser;
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [openDropdown, setOpenDropdown] = useState(null);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const handleLogout = async () => {
    try {
      await axios.post("http://localhost:8080/api/auth/logout");
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      setCurrentUser(null);
      navigate("/signin");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const toggleNotifications = async () => {
    const newState = openDropdown === "notifications" ? null : "notifications";
    setOpenDropdown(newState);
  };
  const handleMarkAsRead = async (notificationId) => {
    try {
      await axios.put(
        `http://localhost:8080/api/notifications/${notificationId}`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error("Error marking as read:", err);
    }
  };

  const toggleUserMenu = (e) => {
    e.preventDefault();
    setOpenDropdown(openDropdown === "user" ? null : "user");
  };

  const handleConfirmAppointment = async (appointmentId) => {
    try {
      const res = await axios.post(
        "http://localhost:8080/api/appointmentparticipant/confirm",
        { appointmentId },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      alert(res.data.message || "Bạn đã xác nhận tham gia thành công!");

      const notifRes = await axios.get(
        `http://localhost:8080/api/notifications/${currentUser.id}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setNotifications(notifRes.data.data);
    } catch (err) {
      console.error("Error confirming participation:", err);
      if (err.response && err.response.data?.message) {
        alert(`${err.response.data.message}`);
      } else {
        alert("Không thể xác nhận lịch hẹn. Vui lòng thử lại sau.");
      }
    }
  };
  const handleOfflineCheckin = async (e, booking) => {
    e.stopPropagation();

    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `http://localhost:8080/api/appointment/mark-joined/${booking.id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        const updated = res.data.data;

        setNotifications((prev) =>
          prev.map((noti) =>
            noti.appointment?.id === booking.id
              ? {
                  ...noti,
                  appointment: {
                    ...noti.appointment,
                    studentJoined: true,
                    mentorJoined: updated.mentorJoined,
                    status: updated.status,
                  },
                }
              : noti
          )
        );

        Swal.fire(
          updated.status === "in_progress"
            ? "Buổi hẹn bắt đầu!"
            : "Bạn đã check-in",
          updated.status === "in_progress"
            ? "Cả 2 bên đã có mặt."
            : "Vui lòng chờ cố vấn đến điểm hẹn.",
          updated.status === "in_progress" ? "success" : "info"
        );
      }
    } catch (err) {
      console.error("Lỗi check-in offline:", err);
    }
  };

  const handleJoin = async (e, booking) => {
    e.stopPropagation();

    if (!booking.meetingLink && booking.method === "online") {
      Swal.fire("Thông báo", "Chưa có đường dẫn phòng họp!", "warning");
      return;
    }

    if (booking.meetingLink) {
      window.open(booking.meetingLink, "_blank");
    }

    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `http://localhost:8080/api/appointment/mark-joined/${booking.id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        const updatedBooking = res.data.data;
        const isStarted = updatedBooking.status === "in_progress";

        setNotifications((prevNotifications) =>
          prevNotifications.map((noti) => {
            if (noti.appointment && noti.appointment.id === booking.id) {
              return {
                ...noti,
                appointment: {
                  ...noti.appointment,
                  studentJoined: true,
                  status: updatedBooking.status,
                  mentorJoined: updatedBooking.mentorJoined,
                },
              };
            }
            return noti;
          })
        );

        if (isStarted) {
          Swal.fire(
            "Đã bắt đầu!",
            "Cả 2 bên đã tham gia. Cuộc họp bắt đầu.",
            "success"
          );
        } else {
          Swal.fire(
            "Đã tham gia",
            "Bạn đã vào phòng. Vui lòng chờ Cố vấn tham gia.",
            "info"
          );
        }
      }
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái tham gia:", err);
    }
  };
  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) return;

    const fetchNotifications = async () => {
      try {
        const url = `http://localhost:8080/api/notifications/${currentUser.id}`;
        const res = await axios.get(url, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });

        setNotifications(Array.isArray(res.data.data) ? res.data.data : []);
      } catch (err) {
        console.error("Error fetching notifications:", err);
      }
    };

    fetchNotifications();
  }, [currentUser, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) return;

    socket.emit("joinUser", currentUser.id);

    socket.on("newNotification", (newNoti) => {
      console.log("New notification received:", newNoti);
      setNotifications((prev) => [newNoti, ...prev]);
    });

    return () => {
      socket.off("newNotification");
    };
  }, [isLoggedIn, currentUser]);

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light sticky-top">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          <i className="fa-solid fa-graduation-cap me-2 text-success"></i>
          Advisr
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#nav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="nav">
          <ul className="navbar-nav ms-auto align-items-lg-center">
            {isLoggedIn && currentUser.role === "mentor" ? (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/mentor-homepage">
                    Tổng quan
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/student-manage">
                    Quản lý sinh viên
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/forum-page">
                    Diễn đàn
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/session-mentor">
                    Lịch cố vấn
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/">
                    Trang chủ
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/mentor-page">
                    Cố vấn
                  </Link>
                </li>

                <li className="nav-item">
                  <Link className="nav-link" to="/faq-page">
                    FAQ
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/forum-page">
                    Diễn đàn
                  </Link>
                </li>
              </>
            )}

            {isLoggedIn && (
              <li className="nav-item dropdown mx-3">
                <button
                  className="btn position-relative"
                  onClick={toggleNotifications}
                >
                  <i className="fa-solid fa-bell fa-lg"></i>
                  {unreadCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {openDropdown === "notifications" && (
                  <div
                    className="dropdown-menu dropdown-menu-end show shadow mt-2 notification-dropdown"
                    style={{
                      right: "0px",
                      width: "300px",
                      maxHeight: "400px",
                      overflowY: "auto",
                    }}
                  >
                    {Array.isArray(notifications) &&
                    notifications.length > 0 ? (
                      notifications.map((n, idx) => (
                        <div
                          key={idx}
                          className={`dropdown-item text-wrap ${
                            n.is_read ? "" : "notification-unread"
                          }`}
                          onClick={() => handleMarkAsRead(n.id)}
                          style={{ cursor: "pointer" }}
                        >
                          <div>
                            <small className="text-muted">
                              {new Date(n.createdAt).toLocaleString()}
                            </small>
                            <br />
                            {n.messages}
                          </div>

                          {/* {n.type === "invite"
                            ? (() => {
                                const appointmentTime = new Date(
                                  n.appointment?.appointment_time
                                );

                                const isPast = appointmentTime < new Date();
                                const isConfirmed =
                                  n.appointment?.participants?.[0]?.status ===
                                  "confirmed";
                                const isCancelled =
                                  n.appointment?.status === "cancelled";

                                if (isConfirmed) {
                                  return (
                                    <span className="btn btn-sm btn-success mt-2 disabled">
                                      Đã xác nhận
                                    </span>
                                  );
                                }

                                if (isCancelled) {
                                  return (
                                    <span className="btn btn-sm btn-secondary mt-2 disabled">
                                      Buổi đã bị hủy
                                    </span>
                                  );
                                }

                                return (
                                  <button
                                    className="btn btn-sm btn-success mt-2"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleConfirmAppointment(
                                        n.appointmentId,
                                        n.id
                                      );
                                    }}
                                    disabled={isPast}
                                    style={{
                                      opacity: isPast ? 0.6 : 1,
                                      cursor: isPast
                                        ? "not-allowed"
                                        : "pointer",
                                    }}
                                  >
                                    {isPast
                                      ? "Hết hạn xác nhận"
                                      : "Xác nhận tham gia"}
                                  </button>
                                );
                              })()
                            : null}
                        </div>
                      ))
                    ) : (
                      <div className="dropdown-item text-muted">
                        Không có thông báo
                      </div>
                    )}
                  </div> */}
                          {n.type === "invite"
                            ? (() => {
                                const appointment = n.appointment;
                                if (!appointment) return null;

                                const appointmentTime = new Date(
                                  appointment.appointment_time
                                );
                                const isFuture = appointmentTime > now; // Chưa đến giờ
                                // Nút sẽ sáng lên nếu không phải là tương lai (tức là đã đến giờ hoặc qua giờ)
                                const isEnabled = !isFuture;

                                const isConfirmed =
                                  appointment.participants?.[0]?.status ===
                                  "confirmed";
                                const isCancelled =
                                  appointment.status === "cancelled";

                                if (isCancelled) {
                                  return (
                                    <span className="btn btn-sm btn-secondary mt-2 w-100 disabled">
                                      Buổi đã bị hủy
                                    </span>
                                  );
                                }

                                if (isConfirmed) {
                                  return (
                                    <div className="d-flex gap-1 mt-2">
                                      <span className="btn btn-sm btn-outline-success disabled flex-grow-1">
                                        <i className="bi bi-check-circle me-1"></i>
                                        Đã xác nhận
                                      </span>

                                      {appointment.method === "online" &&
                                        (appointment.studentJoined ? (
                                          <button
                                            className="btn btn-sm btn-secondary flex-grow-1"
                                            disabled
                                            style={{ cursor: "default" }}
                                          >
                                            <i className="bi bi-check-circle-fill me-1"></i>
                                            Đã tham gia
                                          </button>
                                        ) : (
                                          <button
                                            className="btn btn-sm btn-success flex-grow-1"
                                            onClick={(e) =>
                                              handleJoin(e, appointment)
                                            }
                                            disabled={appointmentTime > now}
                                            style={{
                                              opacity:
                                                appointmentTime > now ? 0.7 : 1,
                                              pointerEvents:
                                                appointmentTime > now
                                                  ? "none"
                                                  : "auto",
                                            }}
                                            title={
                                              appointmentTime > now
                                                ? "Chưa đến giờ hẹn"
                                                : "Vào phòng họp ngay"
                                            }
                                          >
                                            <i className="bi bi-camera-video-fill me-1"></i>
                                            Tham gia
                                          </button>
                                        ))}
                                      {appointment.method === "offline" &&
                                        (appointment.studentJoined ? (
                                          <button
                                            className="btn btn-sm btn-secondary flex-grow-1"
                                            disabled
                                            style={{ cursor: "default" }}
                                          >
                                            <i className="bi bi-check-circle-fill me-1"></i>
                                            Đã tham gia
                                          </button>
                                        ) : (
                                          (() => {
                                            return (
                                              <button
                                                className="btn btn-sm btn-success flex-grow-1"
                                                onClick={(e) =>
                                                  handleOfflineCheckin(
                                                    e,
                                                    appointment
                                                  )
                                                }
                                                // Chỉ cần enabled khi đã đến giờ (không phải tương lai)
                                                disabled={!isEnabled}
                                                style={{
                                                  opacity: isEnabled ? 1 : 0.6,
                                                  cursor: isEnabled
                                                    ? "pointer"
                                                    : "not-allowed",
                                                }}
                                                title={
                                                  isFuture
                                                    ? "Chưa đến giờ hẹn"
                                                    : "Xác nhận đã đến điểm hẹn"
                                                }
                                              >
                                                <i className="bi bi-geo-alt-fill me-1"></i>
                                                Đã đến điểm hẹn
                                              </button>
                                            );
                                          })()
                                        ))}
                                    </div>
                                  );
                                }

                                return (
                                  <button
                                    className="btn btn-sm btn-success mt-2 w-100"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleConfirmAppointment(n.appointmentId);
                                    }}
                                    disabled={appointmentTime < new Date()}
                                    style={{
                                      opacity:
                                        appointmentTime < new Date() ? 0.6 : 1,
                                      cursor:
                                        appointmentTime < new Date()
                                          ? "not-allowed"
                                          : "pointer",
                                    }}
                                  >
                                    {appointmentTime < new Date()
                                      ? "Hết hạn xác nhận"
                                      : "Xác nhận tham gia"}
                                  </button>
                                );
                              })()
                            : null}
                        </div>
                      ))
                    ) : (
                      <div className="dropdown-item text-muted text-center py-3">
                        Không có thông báo
                      </div>
                    )}
                  </div>
                )}
              </li>
            )}

            {!isLoggedIn ? (
              <>
                <li className="nav-item ms-2">
                  <Link className="btn btn-outline-secondary px-3" to="/signin">
                    Đăng nhập
                  </Link>
                </li>
              </>
            ) : (
              <li className="nav-item dropdown ms-lg-3">
                <a
                  className="nav-link dropdown-toggle d-flex align-items-center"
                  href="#"
                  onClick={toggleUserMenu}
                >
                  <img
                    src={
                      currentUser?.avatar ||
                      "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                    }
                    alt="avatar"
                    className="rounded-circle me-2"
                    style={{ width: "32px", height: "32px" }}
                  />
                  <span className="fw-semibold">{currentUser.name}</span>
                </a>
                {openDropdown === "user" && (
                  <ul className="dropdown-menu dropdown-menu-end show shadow mt-2">
                    <li>
                      <Link className="dropdown-item" to="/profile">
                        Hồ sơ cá nhân
                      </Link>
                    </li>

                    {currentUser.role === "mentor" ? (
                      <>
                        <li>
                          <Link
                            className="dropdown-item"
                            to="/appointment-mentor"
                          >
                            Lịch hẹn của tôi
                          </Link>
                        </li>
                        <li>
                          <Link className="dropdown-item" to="/matching-mentor">
                            Góc kết nối
                          </Link>
                        </li>
                        <li>
                          <Link className="dropdown-item" to="/schedule-page">
                            Quản lý lịch trống
                          </Link>
                        </li>
                      </>
                    ) : (
                      <>
                        <li>
                          <Link className="dropdown-item" to="/booking-history">
                            Lịch sử đặt lịch
                          </Link>
                        </li>
                        <li>
                          <Link className="dropdown-item" to="/rating-detail">
                            Lịch sử đánh giá
                          </Link>
                        </li>
                        <li>
                          <Link className="dropdown-item" to="/session-detail">
                            Lịch sử buổi cố vấn
                          </Link>
                        </li>
                      </>
                    )}

                    <li>
                      <Link className="dropdown-item" to="/ib-chat">
                        Chat
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item" to="/settings">
                        Cài đặt & Bảo mật
                      </Link>
                    </li>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button
                        className="dropdown-item text-danger"
                        onClick={handleLogout}
                      >
                        Đăng xuất
                      </button>
                    </li>
                  </ul>
                )}
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
