import { useEffect, useState } from "react";
import axios from "axios";
import "bootstrap-icons/font/bootstrap-icons.css";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import mentorHero from "../../../../assets/image/mentor-hero.png";
import Hero from "../../../../components/Hero/Hero";
import Pagination from "../../../../components/Pagination/Pagination";
import "../../../../layout.css";
import "./BookingPageMentor.css";
import ConsultationDetailModal from "../../../components/ConsultationDetail/ConsultationDetai";

function BookingPageMentor() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [now, setNow] = useState(new Date());
  const [activeTab, setActiveTab] = useState("current");
  const [selectedAppointmentDetail, setSelectedAppointmentDetail] =
    useState(null);

  useEffect(() => {
    const loadData = async () => {
      await fetchAppointments();
      await fetchConnections();
    };
    loadData();
  }, []);

  const fetchAppointments = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        "http://localhost:8080/api/mentorappointment/mentor",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) setAppointments(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConnections = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.get("http://localhost:8080/api/connection", {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error(err);
    }
  };

  const formatDate = (datetime) =>
    new Date(datetime).toLocaleDateString("vi-VN");
  const formatTime = (datetime) =>
    new Date(datetime).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const handleCompleteClick = async (appointment) => {
    if (!appointment.mentorJoined) {
      Swal.fire(
        "Chưa thể hoàn thành",
        "Bạn cần bấm nút 'Tham gia' để điểm danh trước khi hoàn tất buổi hẹn.",
        "warning"
      );
      return;
    }

    if (!appointment.studentJoined) {
      const result = await Swal.fire({
        title: "Sinh viên chưa tham gia!",
        text: "Hệ thống ghi nhận sinh viên chưa bấm nút tham gia. Bạn có chắc chắn buổi học đã diễn ra và muốn hoàn thành?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#158752",
        cancelButtonColor: "#979797ff",
        confirmButtonText: "Vẫn hoàn thành",
        cancelButtonText: "Quay lại",
      });

      if (!result.isConfirmed) return;
    }

    handleUpdateAppointmentMentor(appointment, "completed");
  };

  const handleReschedule = async (appointment) => {
    const nowISO = new Date().toISOString().slice(0, 16);

    const { value: formValues } = await Swal.fire({
      title: "Dời lịch hẹn",
      html: `
        <div class="text-start">
          <label class="form-label fw-bold">Chọn thời gian mới:</label>
          <input type="datetime-local" id="swal-new-time" class="swal2-input m-0 w-100 mb-3" min="${nowISO}">
          
          <label class="form-label fw-bold">Lý do dời lịch:</label>
          <textarea id="swal-reason" class="swal2-textarea m-0 w-100" placeholder="Nhập lý do thay đổi..."></textarea>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Xác nhận dời",
      cancelButtonText: "Hủy",
      preConfirm: () => {
        const newTime = document.getElementById("swal-new-time").value;
        const reason = document.getElementById("swal-reason").value;

        if (!newTime) {
          Swal.showValidationMessage("Vui lòng chọn thời gian mới!");
          return false;
        }
        if (!reason) {
          Swal.showValidationMessage("Vui lòng nhập lý do dời lịch!");
          return false;
        }
        return { newTime, reason };
      },
    });

    if (!formValues) return;

    try {
      const token = localStorage.getItem("token");
      const res = await axios.patch(
        `http://localhost:8080/api/appointment/${appointment.id}/reschedule`,
        {
          newTime: formValues.newTime,
          reason: formValues.reason,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Swal.fire("Thành công!", "Lịch hẹn đã được dời.", "success");
        fetchAppointments();
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || "Dời lịch thất bại";
      Swal.fire("Lỗi!", msg, "error");
    }
  };

  const handleUpdateAppointmentMentor = async (appointment, status) => {
    let cancelReason = "";
    let meetingLink = "";
    let location = "";
    if (status === "rejected" || status === "cancelled") {
      const { value: reason } = await Swal.fire({
        title: status === "rejected" ? "Lý do từ chối" : "Lý do hủy",
        input: "text",
        inputLabel: "Nhập lý do",
        inputPlaceholder: "Nhập lý do...",
        showCancelButton: true,
      });
      if (!reason) return;
      cancelReason = reason;
    }

    if (status === "confirmed") {
      if (appointment.method.toLowerCase() === "online") {
        const { value: link } = await Swal.fire({
          title: "Nhập link phòng online",
          input: "url",
          inputLabel: "Link Zoom/Meet/Teams",
          inputPlaceholder: "https://...",
          showCancelButton: true,
          inputValidator: (value) => {
            if (!value) return "Bạn phải nhập link!";
            const urlPattern = /^(https?:\/\/[^\s]+)$/;
            if (!urlPattern.test(value))
              return "Link không hợp lệ, phải bắt đầu bằng http:// hoặc https://";
            return null;
          },
        });
        if (!link) return;
        meetingLink = link;
      } else if (appointment.method.toLowerCase() === "offline") {
        const { value: formValues } = await Swal.fire({
          title: "Thông tin buổi gặp trực tiếp",

          html: `
            <div class="text-start">
              <label class="form-label fw-bold">Địa điểm:</label>
              <input id="swal-location" class="swal2-input m-0 w-100 mb-3" placeholder="VD: ĐH FPT Quận 9, Thư viện...">
              
              <label class="form-label fw-bold">Phòng cụ thể:</label>
              <input id="swal-room" class="swal2-input m-0 w-100" placeholder="VD: Phòng 301, Bàn số 5...">
            </div>
          `,
          focusConfirm: false,
          showCancelButton: true,
          confirmButtonText: "Xác nhận",
          cancelButtonText: "Hủy",
          preConfirm: () => {
            const loc = document.getElementById("swal-location").value;
            const room = document.getElementById("swal-room").value;

            if (!loc || !room) {
              Swal.showValidationMessage(
                "Vui lòng nhập đầy đủ Địa điểm và Phòng!"
              );
              return false;
            }
            return { loc, room };
          },
        });

        if (!formValues) return;

        location = formValues.loc;
        meetingLink = formValues.room;
      }
    }
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `http://localhost:8080/api/appointment/${appointment.id}`,
        { status, cancelReason, meetingLink, location },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        Swal.fire("Thành công!", "Cập nhật trạng thái thành công.", "success");
        fetchAppointments();
      } else {
        Swal.fire("Thông báo", res.data.message, "warning");
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || "Cập nhật thất bại";
      Swal.fire("Lỗi!", msg, "error");
    }
  };

  const handleJoinMeeting = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.put(
        `http://localhost:8080/api/appointment/mark-joined/${appointmentId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        const updatedAppointment = res.data.data;
        const isStarted = updatedAppointment.status === "in_progress";

        if (isStarted) {
          Swal.fire(
            "Thành công!",
            "Cả 2 bên đã tham gia. Buổi họp đang diễn ra.",
            "success"
          );
        } else {
          Swal.fire(
            "Đã điểm danh!",
            "Vui lòng chờ sinh viên tham gia.",
            "info"
          );
        }
        fetchAppointments();
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.message || "Cập nhật thất bại";
      Swal.fire("Lỗi!", errorMessage, "error");
    }
  };

  const filteredAppointments = appointments.filter((a) => {
    let isTabMatch = false;
    if (activeTab === "current") {
      isTabMatch = [
        "pending",
        "confirmed",
        "in_progress",
        "cancel_pending",
      ].includes(a.status);
    } else if (activeTab === "history") {
      isTabMatch = ["completed", "cancelled", "rejected", "missed"].includes(
        a.status
      );
    } else if (activeTab === "consult_history") {
      isTabMatch =
        a.status === "completed" && a.summary && a.summary.trim() !== "";
    }

    const keyword = searchTerm.toLowerCase();
    const student = a.student || a.connection?.student;
    const isSearchMatch =
      student?.user?.fullname?.toLowerCase().includes(keyword) ||
      student?.id?.toString().includes(keyword);

    return isTabMatch && isSearchMatch;
  });

  const totalPages = Math.ceil(filteredAppointments.length / itemsPerPage);
  const currentAppointments = filteredAppointments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleUpdateSummary = async (appointment) => {
    try {
      const { value: formValues } = await Swal.fire({
        title: "Tổng kết kết quả buổi hẹn",
        html: `
  <div style="text-align:left; width:100%;">

    <label 
      class="swal2-label" 
      style="display:block; margin-bottom:6px; text-align:left; font-weight:600;"
    >
      Vấn đề của sinh viên
    </label>

    <input 
      id="swal-issueStudent" 
      class="swal2-input" 
      placeholder="Nhập vấn đề của sinh viên..."
      value="${appointment.issueStudent || ""}"
      style="width:100%; margin:0 0 14px 0;"
    >

    <label 
      class="swal2-label" 
      style="display:block; margin-bottom:6px; text-align:left; font-weight:600;"
    >
      Kết luận và đề xuất sau buổi cố vấn

    </label>

    <textarea 
      id="swal-summary" 
      class="swal2-textarea"
      placeholder="Nhập nội dung tóm tắt..."
      style="width:100%; margin:0; min-height:90px;"
    >${appointment.summary || ""}</textarea>

  </div>
`,

        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: "Lưu",
        confirmButtonColor: "#198754",
        cancelButtonText: "Hủy",
        cancelButtonColor: "#6c757d",
        preConfirm: () => {
          const summary = document.getElementById("swal-summary").value;
          const issueStudent =
            document.getElementById("swal-issueStudent").value;

          if (!summary || !issueStudent) {
            Swal.showValidationMessage("Vui lòng nhập đầy đủ thông tin!");
            return;
          }

          return { summary, issueStudent };
        },
      });

      if (formValues) {
        const token = localStorage.getItem("token");

        const res = await axios.put(
          `http://localhost:8080/api/appointment/${appointment.id}`,
          {
            summary: formValues.summary,
            issueStudent: formValues.issueStudent,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (res.data.success) {
          Swal.fire(
            "Thành công!",
            "Đã cập nhật thông tin buổi hẹn.",
            "success"
          );

          if (activeTab === "history") {
            fetchAppointments(currentPage);
          } else {
            fetchAppointments();
          }
        } else {
          Swal.fire("Lỗi!", res.data.message || "Không thể lưu.", "error");
        }
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Lỗi!", "Đã xảy ra lỗi khi lưu dữ liệu.", "error");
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
        title="Quản lý lịch hẹn"
        subtitle="Xem và cập nhật các cuộc hẹn do sinh viên đặt để đảm bảo quá trình cố vấn diễn ra hiệu quả"
        background={mentorHero}
      />
      <div className="container py-4">
        <div className="filter-controls filter-split mb-3">
          <div className="filter-left">
            <div className="btn-group w-100" role="group">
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
                Lịch sử lịch hẹn
              </button>
              <button
                className={`btn btn-sm ${
                  activeTab === "consult_history"
                    ? "btn-success"
                    : "btn-outline-success"
                }`}
                onClick={() => {
                  setActiveTab("consult_history");
                  setCurrentPage(1);
                }}
              >
                Lịch sử tư vấn
              </button>
            </div>
          </div>

          <div className="filter-right">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0">
                <i className="bi bi-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-start-0 ps-0"
                placeholder="Tìm tên hoặc MSSV..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ minWidth: "250px" }}
              />
            </div>
          </div>
        </div>

        <div className="table-wrapper">
          <div className="table-responsive">
            <table className="table table-hover align-middle text-center">
              <thead className="table-success">
                <tr>
                  <th>ID</th>
                  <th>Thông tin sinh viên</th>
                  <th>Thông tin lịch hẹn</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {currentAppointments.length > 0 ? (
                  currentAppointments.map((a, idx) => {
                    const student = a.student || a.connection?.student;

                    return (
                      <tr key={a.id}>
                        <td>{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                        <td className="text-start">
                          <div className="fw-semibold">
                            {student?.user?.fullname || "-"}
                          </div>
                          <small className="text-muted d-block">
                            MSSV: {student?.id || "Không có MSSV"}
                          </small>
                          <small className="text-muted d-block">
                            Email: {student?.user?.email || "Không có email"}
                          </small>
                          <small className="text-muted d-block">
                            SĐT: {student?.user?.phone || "Không có SĐT"}
                          </small>
                        </td>

                        <td className="text-start">
                          <div>
                            <small className="text-muted d-block">
                              <strong>Chủ đề:</strong> {a.topic || "-"}
                            </small>
                          </div>
                          <div>
                            <small className="text-muted d-block">
                              <strong>Phương thức:</strong> {a.method || "-"}
                            </small>
                          </div>
                          <div>
                            <small className="text-muted d-block">
                              <strong>Thời gian:</strong>{" "}
                              {formatDate(a.appointment_time)} -{" "}
                              {formatTime(a.appointment_time)}
                            </small>
                          </div>
                          {a.location && (
                            <div>
                              <small className="text-muted d-block">
                                <strong>Địa điểm:</strong> {a.location}
                              </small>
                            </div>
                          )}
                          {a.note && (
                            <div>
                              <small className="text-muted d-block">
                                <strong>Ghi chú:</strong> {a.note}{" "}
                              </small>
                            </div>
                          )}
                          {(activeTab === "history" ||
                            activeTab === "consult_history") &&
                            a.status === "completed" && (
                              <small className="text-muted d-block">
                                <strong>Tóm tắt buổi cố vấn:</strong>{" "}
                                {a.summary || "Chưa có tóm tắt"}
                              </small>
                            )}
                          {(activeTab === "history" ||
                            activeTab === "consult_history") &&
                            a.status === "completed" && (
                              <small className="text-muted d-block">
                                <strong>Vấn đề sinh viên gặp phải:</strong>{" "}
                                {a.issueStudent || "Chưa cập nhật"}
                              </small>
                            )}

                          {a.meetingLink && (
                            <div>
                              {a.method.toLowerCase() === "online" ? (
                                <a
                                  href={a.meetingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <i className="bi bi-link-45deg"></i> Link
                                  Meeting
                                </a>
                              ) : (
                                <small className="text-muted d-block">
                                  <strong>Phòng gặp trực tiếp:</strong>{" "}
                                  {a.meetingLink}
                                </small>
                              )}
                            </div>
                          )}
                          {a.rescheduleReason && (
                            <div
                              className="text-danger"
                              style={{ fontSize: "0.85rem" }}
                            >
                              <strong>Lý do dời:</strong> {a.rescheduleReason}
                            </div>
                          )}
                        </td>

                        <td>
                          <span
                            style={{
                              color:
                                a.status === "pending"
                                  ? "#ffc107"
                                  : a.status === "confirmed" &&
                                    a.cancelRequestStatus === "rejected"
                                  ? "#dc3545"
                                  : a.status === "confirmed"
                                  ? "green"
                                  : a.status === "rejected"
                                  ? "#6c757d"
                                  : a.status === "in_progress"
                                  ? "#d38a1c"
                                  : a.status === "completed"
                                  ? "#0d6efd"
                                  : a.status === "missed"
                                  ? "FireBrick"
                                  : a.status === "cancel_pending"
                                  ? "#0dcaf0"
                                  : a.status === "cancelled"
                                  ? "red"
                                  : "#6c757d",
                            }}
                          >
                            {a.status === "pending"
                              ? "Chờ xác nhận"
                              : a.status === "confirmed" &&
                                a.cancelRequestStatus === "rejected"
                              ? "Yêu cầu hủy bị từ chối"
                              : a.status === "confirmed"
                              ? "Đã xác nhận"
                              : a.status === "rejected"
                              ? "Đã từ chối"
                              : a.status === "in_progress"
                              ? "Đang diễn ra"
                              : a.status === "completed"
                              ? "Đã hoàn thành"
                              : a.status === "missed"
                              ? "Bị lỡ hẹn"
                              : a.status === "cancel_pending"
                              ? "Chờ xác nhận hủy"
                              : a.status === "cancelled"
                              ? "Đã hủy"
                              : "Không rõ"}
                          </span>

                          <div className="mt-2">
                            {(a.status === "cancelled" ||
                              a.status === "rejected" ||
                              a.status === "cancel_pending") && (
                              <small className="text-danger d-block">
                                {a.cancelRequestStatus === "requested" &&
                                  "Sinh viên yêu cầu hủy"}
                                {a.cancelRequestStatus === "approved" &&
                                  "Đã hủy theo yêu cầu SV"}
                                {a.cancelRequestStatus === "rejected" &&
                                  "Từ chối hủy của SV"}
                                {a.cancelRequestStatus === "none" &&
                                  "Cố vấn hủy"}
                                {": " +
                                  (a.cancelReason ||
                                    a.cancelRequestReason ||
                                    "")}
                              </small>
                            )}
                          </div>
                          <div className="mt-2">
                            {a.rescheduleCount > 0 && (
                              <small className="text-muted fst-italic">
                                Đã dời lịch {a.rescheduleCount} lần{" "}
                                <i className="bi bi-info-circle"></i>
                              </small>
                            )}
                          </div>
                        </td>

                        <td>
                          <div className="d-flex flex-wrap align-items-center justify-content-center gap-1">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {
                                // LOGIC ĐIỀU KIỆN Ở ĐÂY
                                if (activeTab === "consult_history") {
                                  // Nếu là tab Lịch sử tư vấn -> Mở Modal chi tiết buổi hẹn (Chat/Notes)
                                  setSelectedAppointmentDetail(a);
                                } else {
                                  // Các tab còn lại -> Mở Modal hồ sơ sinh viên cũ
                                  setSelectedStudent(
                                    a.student || a.connection?.student
                                  );
                                }
                              }}
                              title="Xem chi tiết"
                            >
                              <i className="bi bi-eye me-1"></i> Chi tiết
                            </button>

                            {activeTab !== "consult_history" && (
                              <>
                                {a.status === "completed" && (
                                  <button
                                    className="btn btn-sm btn-outline-warning"
                                    title="Viết tóm tắt buổi gặp"
                                    onClick={() => handleUpdateSummary(a)}
                                  >
                                    <i className="bi bi-journal-text"></i> Tổng
                                    kết
                                  </button>
                                )}

                                {(a.status === "pending" ||
                                  a.status === "confirmed") &&
                                  new Date(a.appointment_time) > now && (
                                    <button
                                      className="btn btn-sm btn-outline-warning"
                                      onClick={() => handleReschedule(a)}
                                      title="Dời lịch hẹn"
                                    >
                                      <i className="bi bi-calendar-range"></i>{" "}
                                      Dời lịch
                                    </button>
                                  )}
                                {a.status === "pending" && (
                                  <>
                                    <button
                                      className="btn btn-sm btn-success"
                                      onClick={() =>
                                        handleUpdateAppointmentMentor(
                                          a,
                                          "confirmed"
                                        )
                                      }
                                      disabled={
                                        new Date(a.appointment_time) < now
                                      }
                                    >
                                      <i className="bi bi-check-circle me-1"></i>{" "}
                                      Đồng ý
                                    </button>
                                    <button
                                      className="btn btn-sm btn-danger"
                                      onClick={() =>
                                        handleUpdateAppointmentMentor(
                                          a,
                                          "rejected"
                                        )
                                      }
                                      disabled={
                                        new Date(a.appointment_time) < now
                                      }
                                    >
                                      <i className="bi bi-x-circle me-1"></i> Từ
                                      chối
                                    </button>
                                  </>
                                )}
                                {a.status === "cancel_pending" &&
                                  a.cancelRequestStatus === "requested" && (
                                    <>
                                      <button
                                        className="btn btn-sm btn-outline-success"
                                        onClick={() =>
                                          handleUpdateAppointmentMentor(
                                            a,
                                            "cancel_approved"
                                          )
                                        }
                                      >
                                        <i className="bi bi-check2-circle me-1"></i>{" "}
                                        Duyệt hủy
                                      </button>
                                      <button
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() =>
                                          handleUpdateAppointmentMentor(
                                            a,
                                            "cancel_rejected"
                                          )
                                        }
                                      >
                                        <i className="bi bi-x-circle me-1"></i>{" "}
                                        Từ chối hủy
                                      </button>
                                    </>
                                  )}
                                {(a.status === "confirmed" ||
                                  a.status === "in_progress") && (
                                  <>
                                    {(a.status === "confirmed" ||
                                      a.status === "in_progress") && (
                                      <>
                                        {a.method.toLowerCase() === "online" &&
                                          a.meetingLink && (
                                            <button
                                              className={`btn btn-sm ${
                                                a.mentorJoined
                                                  ? "btn-success"
                                                  : "btn-outline-success"
                                              }`}
                                              onClick={() => {
                                                window.open(
                                                  a.meetingLink,
                                                  "_blank"
                                                );
                                                setTimeout(
                                                  () => handleJoinMeeting(a.id),
                                                  1000
                                                );
                                              }}
                                              disabled={
                                                a.mentorJoined ||
                                                now <
                                                  new Date(
                                                    a.appointment_time
                                                  ) ||
                                                now -
                                                  new Date(a.appointment_time) >
                                                  1 * 60 * 1000
                                              }
                                            >
                                              <i className="bi bi-camera-video me-1"></i>
                                              {a.mentorJoined
                                                ? "Đã tham gia"
                                                : "Tham gia họp"}
                                            </button>
                                          )}

                                        {a.method.toLowerCase() ===
                                          "offline" && (
                                          <button
                                            className={`btn btn-sm ${
                                              a.mentorJoined
                                                ? "btn-success"
                                                : "btn-outline-success"
                                            }`}
                                            onClick={() =>
                                              handleJoinMeeting(a.id)
                                            }
                                            disabled={
                                              a.mentorJoined ||
                                              now <
                                                new Date(a.appointment_time) ||
                                              now -
                                                new Date(a.appointment_time) >
                                                1 * 60 * 1000
                                            }
                                          >
                                            <i className="bi bi-person-lines-fill me-1"></i>
                                            {a.mentorJoined
                                              ? "Đã tham gia"
                                              : "Tham gia"}
                                          </button>
                                        )}
                                      </>
                                    )}

                                    <button
                                      className="btn btn-sm btn-outline-secondary"
                                      onClick={() =>
                                        handleUpdateAppointmentMentor(
                                          a,
                                          "cancelled"
                                        )
                                      }
                                      disabled={
                                        new Date(a.appointment_time) < now
                                      }
                                    >
                                      <i className="bi bi-x-circle me-1"></i>{" "}
                                      Hủy
                                    </button>

                                    <button
                                      className="btn btn-sm btn-outline-info"
                                      onClick={() => handleCompleteClick(a)}
                                      disabled={
                                        new Date(a.appointment_time) >
                                          new Date() || !a.mentorJoined
                                      }
                                      title={
                                        new Date(a.appointment_time) >
                                        new Date()
                                          ? "Chưa tới giờ hẹn"
                                          : !a.mentorJoined
                                          ? "Cần tham gia buổi họp trước khi hoàn thành"
                                          : "Hoàn thành buổi hẹn"
                                      }
                                    >
                                      <i className="bi bi-check2-square me-1"></i>{" "}
                                      Hoàn thành
                                    </button>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-3">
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
              totalPages={totalPages}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </div>
        {selectedAppointmentDetail && (
          <ConsultationDetailModal
            appointment={selectedAppointmentDetail}
            onClose={() => setSelectedAppointmentDetail(null)}
          />
        )}

        {selectedStudent && (
          <div
            className="modal show d-block"
            tabIndex="-1"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Hồ Sơ</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setSelectedStudent(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-4 text-center">
                      <img
                        src={
                          selectedStudent.user?.avatar ||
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
                      <div>
                        <span className="badge bg-primary me-1">
                          {selectedStudent.role || "student"}
                        </span>
                      </div>
                    </div>
                    <div className="col-md-8">
                      <div className="row g-3">
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Họ tên:
                          </label>{" "}
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.user?.fullname || "-"}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Email:
                          </label>{" "}
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.user?.email || "-"}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Chuyên ngành:
                          </label>{" "}
                          <input
                            type="text"
                            className="form-control"
                            value={selectedStudent.major || "-"}
                            readOnly
                          />
                        </div>
                        <div className="col-md-12">
                          <label className="form-label fw-semibold">
                            Chủ đề:
                          </label>{" "}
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
                <div className="modal-footer">
                  <button
                    className="btn btn-secondary me-2"
                    onClick={() => setSelectedStudent(null)}
                  >
                    Đóng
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

export default BookingPageMentor;
