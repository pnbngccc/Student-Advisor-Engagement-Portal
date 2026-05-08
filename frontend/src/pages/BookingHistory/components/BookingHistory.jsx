import { useEffect, useState } from "react";
import axios from "axios";
import "bootstrap-icons/font/bootstrap-icons.css";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import "bootstrap/dist/css/bootstrap.min.css";
import Pagination from "../../../components/Pagination/Pagination";
import mentorHero from "../../../assets/image/mentor-hero.png";
import Hero from "../../../components/Hero/Hero";
import { useNavigate } from "react-router-dom";

export default function BookingHistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  const [historyList, setHistoryList] = useState([]);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState("current");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem("token");
        const user = JSON.parse(localStorage.getItem("user"));
        if (!token || !user?.id) return;

        const res = await axios.get(
          `http://localhost:8080/api/appointment/student/${user.id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (res.data.success) {
          setBookings(res.data.data);
        } else {
          setErrorMessage("Không tải được lịch sử đặt lịch.");
        }
      } catch (err) {
        console.error("Lỗi tải lịch sử:", err);
        setErrorMessage("Có lỗi xảy ra khi tải lịch sử.");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const fetchHistoryBooking = async (page) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:8080/api/appointment/student-history?page=${page}&limit=${itemsPerPage}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setHistoryList(res.data.data || []);
        setHistoryTotalPages(res.data.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error("Lỗi tải lịch sử:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (activeTab === "history") {
      fetchHistoryBooking(currentPage);
    }
  }, [activeTab, currentPage]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentActiveList = bookings.filter((b) => {
    const isCurrent = [
      "pending",
      "confirmed",
      "in_progress",
      "cancel_pending",
    ].includes(b.status);

    const keyword = searchTerm.toLowerCase();
    const mentorName =
      b.connection?.mentor?.user?.fullname?.toLowerCase() || "";
    const topic = b.topic?.toLowerCase() || "";
    return (
      isCurrent && (mentorName.includes(keyword) || topic.includes(keyword))
    );
  });

  let displayedData = [];
  let totalPagesToShow = 1;

  if (activeTab === "current") {
    const indexOfLast = currentPage * itemsPerPage;
    const indexOfFirst = indexOfLast - itemsPerPage;
    displayedData = currentActiveList.slice(indexOfFirst, indexOfLast);
    totalPagesToShow = Math.ceil(currentActiveList.length / itemsPerPage);
  } else {
    displayedData = historyList;
    totalPagesToShow = historyTotalPages;
  }
  const formatDate = (datetime) =>
    new Date(datetime).toLocaleDateString("vi-VN");

  const formatTime = (datetime) =>
    new Date(datetime).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  const handleJoin = async (booking) => {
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

        setBookings((prev) =>
          prev.map((b) =>
            b.id === booking.id
              ? {
                  ...b,
                  studentJoined: true,
                  status: updatedBooking.status,
                  mentorJoined: updatedBooking.mentorJoined,
                }
              : b
          )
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
            "Bạn đã vào phòng. Vui lòng chờ Cố vấn tham gia để bắt đầu.",
            "info"
          );
        }
      }
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái tham gia:", err);
      Swal.fire("Lỗi", "Không thể cập nhật trạng thái tham gia", "error");
    }
  };
  const handleCancel = async (booking) => {
    const { isConfirmed } = await Swal.fire({
      title: "Xác nhận hủy lịch",
      text: `Bạn có chắc chắn muốn hủy lịch với ${
        booking.connection?.mentor?.user?.fullname || "cố vấn"
      }?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Tiếp tục hủy",
      cancelButtonText: "Đóng",
    });

    if (!isConfirmed) return;

    const { value: reason } = await Swal.fire({
      title: "Nhập lý do hủy lịch",
      input: "text",
      inputPlaceholder: "Ví dụ: Tôi có việc đột xuất...",
      showCancelButton: true,
      confirmButtonText: "Xác nhận hủy",
      cancelButtonText: "Đóng",
      inputValidator: (value) => {
        if (!value) return "Vui lòng nhập lý do hủy!";
      },
    });

    if (!reason) return;

    try {
      const token = localStorage.getItem("token");

      const isConfirmed = booking.status === "confirmed";
      const payload = isConfirmed
        ? { cancelReason: reason }
        : { status: "cancelled", cancelReason: reason };

      const res = await axios.put(
        `http://localhost:8080/api/appointment/${booking.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === booking.id
              ? isConfirmed
                ? {
                    ...b,
                    cancelRequestStatus: "requested",
                    status: "cancel_pending",
                  }
                : { ...b, status: "cancelled" }
              : b
          )
        );

        if (isConfirmed) {
          Swal.fire(
            "Đã gửi yêu cầu!",
            "Yêu cầu hủy lịch của bạn đang chờ xác nhận từ cố vấn.",
            "info"
          );
        } else {
          Swal.fire(
            "Đã hủy!",
            "Lịch của bạn đã được hủy thành công.",
            "success"
          );
        }
      } else {
        Swal.fire("Lỗi!", res.data.message || "Hủy lịch thất bại.", "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Lỗi!",
        err.response?.data?.message || "Không thể hủy lịch.",
        "error"
      );
    }
  };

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
        title="Quản lý lịch hẹn của bạn"
        subtitle="Xem lại, theo dõi và quản lý các cuộc hẹn với cố vấn học tập một cách tiện lợi và nhanh chóng."
        background={mentorHero}
      />

      <div className="container py-4 min-vh-100">
        {successMessage && (
          <div className="alert alert-success alert-dismissible fade show">
            {successMessage}
            <button
              type="button"
              className="btn-close"
              onClick={() => setSuccessMessage("")}
            ></button>
          </div>
        )}

        {errorMessage && (
          <div className="alert alert-danger alert-dismissible fade show">
            {errorMessage}
            <button
              type="button"
              className="btn-close"
              onClick={() => setErrorMessage("")}
            ></button>
          </div>
        )}
        <div className="filter-controls filter-split mb-3">
          <div className="filter-left">
            <div className="btn-group w-100">
              <button
                className={`btn btn-sm ${
                  activeTab === "current"
                    ? "btn-success"
                    : "btn-outline-success"
                }`}
                onClick={() => {
                  setActiveTab("current");
                  setCurrentPage(1);
                }}
              >
                Lịch hiện tại
              </button>
              <button
                className={`btn btn-sm ${
                  activeTab === "history"
                    ? "btn-success"
                    : "btn-outline-success"
                }`}
                onClick={() => {
                  setActiveTab("history");
                  setCurrentPage(1);
                }}
              >
                Lịch sử
              </button>
            </div>
          </div>

          <div className="filter-right">
            <div className="input-group">
              <input
                type="text"
                className="form-control ps-2"
                placeholder="Tìm kiếm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ minWidth: "250px" }}
              />
            </div>
          </div>
        </div>
        <div className="table-wrapper">
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-success">
                <tr className="text-center">
                  <th>ID</th>
                  <th>Thông tin cố vấn</th>
                  <th>Chủ đề</th>
                  <th>Thông tin lịch hẹn</th>
                  <th>Ngày</th>
                  <th>Giờ</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayedData.length > 0 ? (
                  displayedData.map((booking, idx) => (
                    <tr key={booking.id} className="text-center">
                      <td>{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                      <td>
                        <div>
                          <strong>
                            {booking.connection?.mentor?.user?.fullname ||
                              "N/A"}
                          </strong>
                        </div>
                        <div>
                          <small className="text-muted">
                            Email:{" "}
                            {booking.connection?.mentor?.user?.email || "N/A"}
                          </small>
                        </div>
                        <div>
                          <small className="text-muted">
                            SĐT:{" "}
                            {booking.connection?.mentor?.user?.phone || "N/A"}
                          </small>
                        </div>
                      </td>

                      <td>{booking.topic}</td>
                      <td>
                        <div>
                          <small className="text-muted">
                            <strong>Hình thức:</strong> {booking.method}
                          </small>
                        </div>
                        {activeTab === "history" &&
                          booking.status === "completed" && (
                            <small className="text-muted d-block">
                              <strong>Tóm tắt buổi cố vấn:</strong>{" "}
                              {booking.summary || "Chưa có tóm tắt"}
                            </small>
                          )}
                        {activeTab === "history" &&
                          booking.status === "completed" && (
                            <small className="text-muted d-block">
                              <strong>Vấn đề gặp phải:</strong>{" "}
                              {booking.issueStudent || "Chưa có"}
                            </small>
                          )}
                        {booking.meetingLink && (
                          <div>
                            {booking.method.toLowerCase() === "online" ? (
                              <a
                                href={booking.meetingLink}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="bi bi-link-45deg"></i> Link
                                Meeting
                              </a>
                            ) : (
                              <small className="text-muted d-block">
                                <strong>Phòng gặp trực tiếp:</strong>{" "}
                                {booking.meetingLink}
                              </small>
                            )}
                          </div>
                        )}
                        {booking.method === "offline" && (
                          <div>
                            <small className="text-muted">
                              <strong>Địa điểm: </strong>

                              {booking.location
                                ? booking.location
                                : "Chưa cập nhật"}
                            </small>
                          </div>
                        )}

                        {(booking.status === "cancelled" ||
                          booking.status === "rejected" ||
                          booking.status === "cancel_pending") && (
                          <small className="text-danger d-block">
                            {booking.cancelRequestStatus === "requested" && (
                              <>
                                <strong>Sinh viên yêu cầu hủy:</strong>{" "}
                                {booking.cancelRequestReason ||
                                  "Không có lý do"}
                              </>
                            )}

                            {booking.cancelRequestStatus === "approved" && (
                              <>
                                <strong>
                                  Buổi cố vấn đã được hủy theo yêu cầu sinh
                                  viên:
                                </strong>{" "}
                                {booking.cancelRequestReason ||
                                  "Không có lý do"}
                              </>
                            )}

                            {booking.cancelRequestStatus === "rejected" && (
                              <>
                                <strong>
                                  Yêu cầu hủy của sinh viên bị cố vấn từ chối:
                                </strong>{" "}
                                {booking.cancelReason || "Không có lý do"}
                              </>
                            )}

                            {booking.cancelRequestStatus === "none" && (
                              <>
                                <strong>Buổi cố vấn bị hủy bởi cố vấn:</strong>{" "}
                                {booking.cancelReason || "Không có lý do"}
                              </>
                            )}
                          </small>
                        )}
                      </td>

                      <td>{formatDate(booking.appointment_time)}</td>
                      <td>{formatTime(booking.appointment_time)}</td>
                      <td>
                        {booking.status === "pending" && (
                          <span
                            style={{
                              color: "orange",
                            }}
                          >
                            Chờ xác nhận
                          </span>
                        )}
                        {booking.status === "confirmed" && (
                          <span
                            style={{
                              color: "green",
                            }}
                          >
                            Đã xác nhận
                          </span>
                        )}
                        {booking.status === "completed" && (
                          <span
                            style={{
                              color: "blue",
                            }}
                          >
                            Đã hoàn thành
                          </span>
                        )}
                        {booking.status === "missed" && (
                          <span
                            style={{
                              color: "FireBrick",
                            }}
                          >
                            Bị lỡ hẹn
                          </span>
                        )}
                        {booking.status === "rejected" && (
                          <span
                            style={{
                              color: "#dc3545",
                            }}
                          >
                            Bị từ chối
                          </span>
                        )}
                        {booking.status === "in_progress" && (
                          <span
                            style={{
                              color: "#d38a1c",
                            }}
                          >
                            Đang diễn ra
                          </span>
                        )}

                        {booking.status === "cancelled" && (
                          <span
                            style={{
                              color: "red",
                            }}
                          >
                            Đã hủy
                          </span>
                        )}
                        {booking.cancelRequestStatus === "requested" &&
                          booking.status === "cancel_pending" && (
                            <span
                              style={{
                                color: "dark",
                              }}
                            >
                              Chờ xác nhận hủy
                            </span>
                          )}
                      </td>
                      <td className="text-center">
                        {activeTab === "current" &&
                          (booking.status === "confirmed" ||
                            booking.status === "in_progress") && (
                            <button
                              className={`btn btn-sm me-1 ${
                                booking.studentJoined
                                  ? "btn-success"
                                  : "btn-outline-success"
                              }`}
                              onClick={() => handleJoin(booking)}
                              title={
                                booking.studentJoined
                                  ? "Bạn đã điểm danh, chờ cố vấn vào phòng"
                                  : "Vào phòng họp ngay"
                              }
                              disabled={
                                booking.studentJoined ||
                                new Date(booking.appointment_time) > now
                              }
                              style={{
                                opacity:
                                  booking.studentJoined ||
                                  new Date(booking.appointment_time) > now
                                    ? 0.7
                                    : 1,
                                pointerEvents:
                                  booking.studentJoined ||
                                  new Date(booking.appointment_time) > now
                                    ? "none"
                                    : "auto",
                              }}
                            >
                              <i className="bi bi-camera-video-fill me-1"></i>
                              {booking.studentJoined
                                ? "Đã tham gia"
                                : "Tham gia"}
                            </button>
                          )}

                        <button
                          className="btn btn-outline-danger btn-sm me-1"
                          onClick={() => handleCancel(booking)}
                          disabled={
                            ["completed", "cancelled", "rejected"].includes(
                              booking.status
                            ) ||
                            new Date(booking.appointment_time) < now ||
                            booking.cancelRequestStatus === "requested" ||
                            booking.cancelRequestStatus === "approved" ||
                            booking.cancelRequestStatus === "rejected"
                          }
                          style={{
                            opacity:
                              ["completed", "cancelled", "rejected"].includes(
                                booking.status
                              ) ||
                              booking.status === "in_progress" ||
                              new Date(booking.appointment_time) < now ||
                              booking.cancelRequestStatus === "requested" ||
                              booking.cancelRequestStatus === "approved" ||
                              booking.cancelRequestStatus === "rejected"
                                ? 0.5
                                : 1,
                            pointerEvents:
                              ["completed", "cancelled", "rejected"].includes(
                                booking.status
                              ) ||
                              new Date(booking.appointment_time) < now ||
                              booking.cancelRequestStatus === "requested" ||
                              booking.cancelRequestStatus === "approved" ||
                              booking.cancelRequestStatus === "rejected"
                                ? "none"
                                : "auto",
                          }}
                          title="Hủy đặt lịch"
                        >
                          <i className="bi bi-x-circle me-1"></i>
                          {""}
                          Hủy
                        </button>
                        {booking.status === "completed" && (
                          <button
                            className="btn btn-outline-success btn-sm"
                            onClick={() => navigate(`/rating/${booking.id}`)}
                          >
                            <i className="bi bi-star-fill me-1"></i> Đánh giá
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="text-center py-4">
                      Không có lịch hẹn nào
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="pagination-wrapper">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPagesToShow}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </div>
      </div>
    </>
  );
}
