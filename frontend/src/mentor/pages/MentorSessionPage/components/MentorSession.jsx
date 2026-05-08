import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import axios from "axios";
import mentorHero from "../../../../assets/image/mentor-hero.png";
import { FeedbackModal, FormModal } from "../../../components/Modal/Modal";
import Pagination from "../../../../components/Pagination/Pagination";
import Hero from "../../../../components/Hero/Hero";
import { Modal, Button } from "react-bootstrap";
import "../../../../layout.css";
import { socket } from "../../../../utils/socket";
import "./MentorSession.css";
function MentorSession() {
  const [appointments, setAppointments] = useState([]);
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    topic: "",
    appointment_time: "",
    location: "",
    note: "",
    method: "online",
    status: "pending",
    participants: [],
    meetingLink: "",
    id: null,
    summary: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");

  const [showFormModal, setShowFormModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [currentFeedbackData, setCurrentFeedbackData] = useState({});
  const [studentsInModal, setStudentsInModal] = useState([]);
  const [currentAppointmentId, setCurrentAppointmentId] = useState(null);
  const [currentParticipants, setCurrentParticipants] = useState([]);
  const [showParticipantsModal, setShowParticipantsModal] = useState(false);
  const [sortOrder, setSortOrder] = useState("desc");
  const [showMeetingLinkModal, setShowMeetingLinkModal] = useState(false);
  const [currentAppointmentForLink, setCurrentAppointmentForLink] =
    useState(null);
  const [newMeetingLink, setNewMeetingLink] = useState("");
  const [showRescheduleForm, setShowRescheduleForm] = useState(false);
  const [currentAppointment, setCurrentAppointment] = useState(null);
  const [rescheduleTime, setRescheduleTime] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const [historyList, setHistoryList] = useState([]);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState("current");
  useEffect(() => {
    socket.on("appointment-updated", (newData) => {
      setAppointments((prev) =>
        prev.map((item) => (item.id === newData.id ? newData : item))
      );
    });

    socket.on("appointment-created", (newData) => {
      setAppointments((prev) => [newData, ...prev]);
    });

    return () => {
      socket.off("appointment-updated");
      socket.off("appointment-created");
    };
  }, []);
  useEffect(() => {
    fetchAppointments();
    fetchStudents();
  }, [role]);

  useEffect(() => {
    appointments.forEach((a) => fetchFeedbacks(a.id));
  }, [appointments]);

  const fetchAppointments = async () => {
    try {
      const { data } = await axios.get(
        "http://localhost:8080/api/mentorappointment/mentor-session",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log("Appointments API response:", data);

      setAppointments(data.success ? data.data || [] : []);
    } catch (err) {
      console.error(err);
      setAppointments([]);
    }
  };

  const fetchHistoryAppointments = async (page) => {
    try {
      const res = await axios.get(
        `http://localhost:8080/api/mentorappointment/mentor-history?page=${page}&limit=${itemsPerPage}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setHistoryList(res.data.data || []);
        setHistoryTotalPages(res.data.pagination?.totalPages || 1);

        if (res.data.data) {
          res.data.data.forEach((a) => fetchFeedbacks(a.id));
        }
      }
    } catch (err) {
      console.error("Lỗi lấy lịch sử:", err);
      setHistoryList([]);
    }
  };
  useEffect(() => {
    if (activeTab === "history") {
      fetchHistoryAppointments(currentPage);
    }
  }, [activeTab, currentPage]);
  const fetchStudents = async () => {
    if (role !== "mentor") return;
    try {
      const mentorId = localStorage.getItem("mentorId");
      const res = await axios.get(
        `http://localhost:8080/api/student?mentorId=${mentorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) setStudents(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFeedbacks = async (appointmentId) => {
    if (!appointmentId) return;
    try {
      const res = await axios.get(
        `http://localhost:8080/api/feedback/${appointmentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setCurrentFeedbackData((prev) => ({
          ...prev,
          [appointmentId]: res.data.data || [],
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage("");
  };

  const resetForm = () => {
    setFormData({
      topic: "",
      appointment_time: "",
      location: "",
      note: "",
      method: "online",
      status: "pending",
      participants: [],
      meetingLink: "",
      id: null,
      summary: "",
    });
    setErrors({});
    setErrorMessage("");
    setShowFormModal(false);
  };

  const handleAdd = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = { ...formData, type: "mentor_session" };

      if (payload.method === "online" && !payload.meetingLink) {
        payload.meetingLink = "";
      }

      const res = await axios.post(
        "http://localhost:8080/api/appointment",
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setSuccessMessage("Thêm buổi cố vấn thành công");

        fetchAppointments();
        setTimeout(() => {
          resetForm();
          setSuccessMessage("");
        }, 1000);
      } else {
        setErrorMessage(res.data.message || "Không thể thêm buổi cố vấn");
      }
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || "Lỗi khi thêm buổi cố vấn"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = { ...formData, type: "mentor_session" };

      if (payload.method === "online" && !payload.meetingLink) {
        payload.meetingLink = "";
      }

      const res = await axios.put(
        `http://localhost:8080/api/appointment/${formData.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setSuccessMessage("Cập nhật buổi cố vấn thành công");
        fetchAppointments();
        setTimeout(() => {
          resetForm();
          setSuccessMessage("");
        }, 1000);
      } else {
        setErrorMessage(res.data.message || "Không thể cập nhật buổi cố vấn");
      }
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || "Lỗi khi cập nhật buổi cố vấn"
      );
    } finally {
      setSubmitting(false);
    }
  };
  const handleReschedule = (appointment) => {
    setCurrentAppointment(appointment);
    setShowRescheduleForm(true);
    setRescheduleTime(
      new Date(appointment.appointment_time).toISOString().slice(0, 16)
    );
    setRescheduleReason("");
  };
  const confirmReschedule = async () => {
    if (!rescheduleTime) {
      Swal.fire("Lỗi", "Vui lòng chọn thời gian hợp lệ!", "error");
      return;
    }

    if (!rescheduleReason.trim()) {
      Swal.fire("Lỗi", "Vui lòng nhập lý do dời lịch!", "warning");
      return;
    }

    try {
      const res = await axios.patch(
        `http://localhost:8080/api/appointment/${currentAppointment.id}/reschedule`,
        {
          newTime: rescheduleTime,
          reason: rescheduleReason,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.success) {
        Swal.fire("Thành công!", "Đã dời lịch hẹn.", "success");
        fetchAppointments();
        setShowRescheduleForm(false);
      } else {
        Swal.fire("Lỗi!", res.data.message, "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Lỗi!",
        err.response?.data?.message || "Không thể dời lịch!",
        "error"
      );
    }
  };

  // const handleStatusChange = async (id, newStatus) => {
  //   try {
  //     const currentAppointment = appointments.find((a) => a.id === id);
  //     let payload = { status: newStatus };

  //     if (
  //       newStatus === "confirmed" &&
  //       currentAppointment.method === "online" &&
  //       !currentAppointment.meetingLink
  //     ) {
  //       setCurrentAppointmentForLink(currentAppointment);
  //       setShowMeetingLinkModal(true);
  //       return;
  //     }

  //     if (newStatus === "cancelled") {
  //       const { value: reason } = await Swal.fire({
  //         title: "Nhập lý do hủy",
  //         input: "textarea",
  //         inputLabel: "Vui lòng nhập lý do hủy buổi cố vấn:",
  //         showCancelButton: true,
  //         inputValidator: (value) => (!value ? "Vui lòng nhập lý do!" : null),
  //       });
  //       if (!reason) return;
  //       payload.cancelReason = reason;
  //     }

  //     const res = await axios.put(
  //       `http://localhost:8080/api/appointment/${id}`,
  //       payload,
  //       { headers: { Authorization: `Bearer ${token}` } }
  //     );

  //     if (res.data.success) {
  //       fetchAppointments();
  //     }
  //   } catch (err) {
  //     setErrorMessage(
  //       err.response?.data?.message || "Không thể cập nhật trạng thái"
  //     );
  //   }
  // };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const currentAppointment = appointments.find((a) => a.id === id);

      // LOGIC MỚI: Kiểm tra điều kiện khi chọn "Hoàn thành"
      if (newStatus === "completed") {
        // 1. Kiểm tra Mentor đã join chưa
        if (!currentAppointment.mentorJoined) {
          Swal.fire(
            "Chưa thể hoàn thành",
            "Bạn cần bấm nút 'Tham gia' để điểm danh trước khi hoàn tất buổi hẹn.",
            "warning"
          );
          // Return ngay để chặn API call, Select box sẽ giữ nguyên giá trị cũ (hoặc người dùng bấm ra ngoài để hủy edit)
          return;
        }

        // 2. Kiểm tra Student đã join chưa
        if (!currentAppointment.studentJoined) {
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

          // Nếu người dùng chọn "Quay lại" hoặc click ra ngoài
          if (!result.isConfirmed) return;
        }
      }

      let payload = { status: newStatus };

      if (
        newStatus === "confirmed" &&
        currentAppointment.method === "online" &&
        !currentAppointment.meetingLink
      ) {
        setCurrentAppointmentForLink(currentAppointment);
        setShowMeetingLinkModal(true);
        return;
      }

      if (newStatus === "cancelled") {
        const { value: reason } = await Swal.fire({
          title: "Nhập lý do hủy",
          input: "textarea",
          inputLabel: "Vui lòng nhập lý do hủy buổi cố vấn:",
          showCancelButton: true,
          inputValidator: (value) => (!value ? "Vui lòng nhập lý do!" : null),
        });
        if (!reason) return;
        payload.cancelReason = reason;
      }

      const res = await axios.put(
        `http://localhost:8080/api/appointment/${id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        fetchAppointments();
      }
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || "Không thể cập nhật trạng thái"
      );
    }
  };
  const handleAddFeedback = async (data) => {
    if (!currentAppointmentId)
      return Swal.fire("Lỗi!", "Appointment không hợp lệ", "error");
    if (!data.participantId)
      return Swal.fire("Lỗi!", "Vui lòng chọn sinh viên.", "error");

    const selectedParticipant = studentsInModal.find(
      (p) => p.id === Number(data.participantId)
    );
    if (!selectedParticipant)
      return Swal.fire("Lỗi!", "Không tìm thấy participant hợp lệ.", "error");

    try {
      const res = await axios.post(
        `http://localhost:8080/api/feedback`,
        {
          ...data,
          appointmentId: currentAppointmentId,
          participantId: selectedParticipant.id,
          type: "mentor_to_student",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        Swal.fire("Thành công!", "Đã lưu đánh giá.", "success");
        setShowFeedbackModal(false);

        if (activeTab === "history") {
          fetchHistoryAppointments(currentPage);
        } else {
          fetchAppointments();
        }
      } else {
        Swal.fire(
          "Lỗi!",
          res.data.message || "Không thể lưu đánh giá.",
          "error"
        );
      }
    } catch (err) {
      Swal.fire(
        "Lỗi!",
        err.response?.data?.message || "Không thể lưu đánh giá.",
        "error"
      );
    }
  };
  const handleJoinMeeting = async (appointment) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `http://localhost:8080/api/appointment/mark-joined/${appointment.id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        Swal.fire("Thành công!", "Bạn đã tham gia cuộc họp!", "success");
        fetchAppointments();
      } else {
        Swal.fire("Lỗi!", response.data.message, "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Lỗi!",
        err.response?.data?.message || "Không thể đánh dấu tham gia",
        "error"
      );
    }
  };

  const handleUpdateSummary = async (appointment) => {
    try {
      const { value: summary } = await Swal.fire({
        title: "Tóm tắt buổi cố vấn",
        input: "textarea",
        inputLabel: "Ghi lại nội dung chính, kết quả buổi gặp:",
        inputPlaceholder: "Nhập nội dung tóm tắt tại đây...",
        inputValue: appointment.summary || "",
        showCancelButton: true,
        confirmButtonText: "Lưu tóm tắt",
        confirmButtonColor: "#198754",
        cancelButtonText: "Hủy",
        cancelButtonColor: "#6c757d",
        inputValidator: (value) => {
          if (!value) {
            return "Bạn cần viết gì đó!";
          }
        },
      });

      if (summary) {
        const res = await axios.put(
          `http://localhost:8080/api/appointment/${appointment.id}`,
          { summary: summary },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res.data.success) {
          Swal.fire("Thành công!", "Đã lưu tóm tắt.", "success");

          if (activeTab === "history") {
            fetchHistoryAppointments(currentPage);
          } else {
            fetchAppointments();
          }
        } else {
          Swal.fire("Lỗi!", res.data.message || "Không thể lưu.", "error");
        }
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Lỗi!", "Đã xảy ra lỗi khi lưu tóm tắt.", "error");
    }
  };

  const displayedCurrent = appointments
    .filter((a) => ["pending", "confirmed", "in_progress"].includes(a.status))
    .sort((a, b) => {
      const dateA = new Date(a.appointment_time);
      const dateB = new Date(b.appointment_time);
      return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
    });

  let dataToShow = [];
  let totalPagesToShow = 1;

  if (activeTab === "current") {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    dataToShow = displayedCurrent.slice(indexOfFirstItem, indexOfLastItem);
    totalPagesToShow = Math.ceil(displayedCurrent.length / itemsPerPage);
  } else {
    dataToShow = historyList;
    totalPagesToShow = historyTotalPages;
  }
  return (
    <>
      <Hero
        title="Quản lý buổi cố vấn"
        subtitle="Chủ động sắp xếp và quản lý các buổi gặp gỡ để đồng hành cùng sinh viên"
        background={mentorHero}
      />

      <div className="container py-4">
        <div className="filter-controls filter-split mb-3">
          <div className="filter-left">
            <div className="btn-group me-3">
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
            <select
              className="form-select w-auto"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="desc">Mới nhất</option>
              <option value="asc">Cũ nhất</option>
            </select>
            <button
              className="btn btn-success text-nowrap"
              onClick={() => setShowFormModal(true)}
            >
              <i className="bi bi-plus-lg me-1"></i> Thêm buổi cố vấn
            </button>
          </div>
        </div>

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
        <div className="table-wrapper">
          <div className="table-responsive">
            <table className="table table-hover align-middle text-center">
              <thead className="table-success">
                <tr>
                  <th style={{ width: "5%" }}>ID</th>
                  <th style={{ width: "11%" }}>Chủ đề</th>
                  <th style={{ width: "10%" }}>Thời gian</th>
                  <th style={{ width: "20%" }}>Thông tin buổi gặp</th>
                  <th style={{ width: "12%" }}>Sinh viên tham gia</th>
                  <th style={{ width: "10%" }}>Trạng thái</th>
                  <th style={{ width: "20%" }}>Đánh giá</th>
                  <th style={{ width: "10%" }}></th>
                </tr>
              </thead>
              <tbody>
                {dataToShow.length > 0 ? (
                  dataToShow.map((a, idx) => (
                    <tr key={a.id}>
                      <td>{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                      <td>{a.topic}</td>
                      <td>
                        {new Date(a.appointment_time).toLocaleString("vi-VN")}
                      </td>
                      <td className="text-start">
                        <div className="p-2">
                          <small className="text-muted d-block">
                            <strong>Địa điểm:</strong>{" "}
                            {a.location || "Chưa cập nhật"}
                          </small>
                          <small className="text-muted d-block">
                            <strong>Phương thức:</strong>{" "}
                            {a.method || "Không rõ"}
                          </small>
                          {activeTab === "history" &&
                            a.status === "completed" && (
                              <small className="text-muted d-block">
                                <strong>Tóm tắt buổi cố vấn:</strong>{" "}
                                {a.summary || "Chưa có tóm tắt"}
                              </small>
                            )}

                          <small className="text-muted d-block">
                            <div>
                              {a.method?.toLowerCase() === "online" ? (
                                a.meetingLink ? (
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
                                    Chưa có link meeting
                                  </small>
                                )
                              ) : (
                                <small className="text-muted d-block">
                                  <strong>Phòng gặp trực tiếp:</strong>{" "}
                                  {a.meetingLink || "Chưa có thông tin"}
                                </small>
                              )}
                            </div>
                          </small>

                          {a.status === "cancelled" && (
                            <small
                              className="text-danger d-block"
                              style={{
                                display: "flex",
                                gap: "4px",
                                flexWrap: "wrap",
                              }}
                            >
                              <strong>
                                {a.cancelReason ===
                                "Buổi cố vấn của bạn đã đến giờ nhưng chưa có ai xác nhận!"
                                  ? "Lý do hủy: "
                                  : "Lý do từ chối:"}
                              </strong>
                              <span>{a.cancelReason || "Không có lý do"}</span>
                            </small>
                          )}
                          {a.rescheduleReason && (
                            <div
                              className="text-danger"
                              style={{ fontSize: "0.85rem" }}
                            >
                              <strong>Lý do dời:</strong> {a.rescheduleReason}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        {a.participants?.length > 0 ? (
                          <ul
                            className="mb-0"
                            style={{ listStyleType: "none", paddingLeft: 0 }}
                          >
                            {a.participants.map((p) => {
                              const name =
                                p.student.user.fullname || "Chưa có tên";
                              return <li key={p.id}>{name}</li>;
                            })}
                          </ul>
                        ) : (
                          <span className="text-muted">Chưa có</span>
                        )}
                      </td>
                      <td
                        onDoubleClick={() =>
                          setAppointments((prev) =>
                            prev.map((item) =>
                              item.id === a.id
                                ? { ...item, isEditing: true }
                                : item
                            )
                          )
                        }
                        style={{ cursor: "pointer" }}
                      >
                        {a.isEditing ? (
                          <select
                            className="form-select form-select-sm"
                            value={a.status}
                            autoFocus
                            onChange={(e) =>
                              handleStatusChange(a.id, e.target.value)
                            }
                            onBlur={() =>
                              setAppointments((prev) =>
                                prev.map((item) =>
                                  item.id === a.id
                                    ? { ...item, isEditing: false }
                                    : item
                                )
                              )
                            }
                          >
                            <option
                              value="pending"
                              disabled={
                                new Date(a.appointment_time) < new Date()
                              }
                            >
                              Đang chờ
                            </option>
                            <option
                              value="confirmed"
                              disabled={
                                new Date(a.appointment_time) < new Date()
                              }
                            >
                              Đã xác nhận
                            </option>
                            <option
                              value="in_progress"
                              disabled={
                                a.status !== "confirmed" ||
                                new Date(a.appointment_time) > new Date()
                              }
                            >
                              Đang diễn ra
                            </option>
                            <option value="missed" disabled>
                              Bị lỡ hẹn
                            </option>

                            <option
                              value="cancelled"
                              disabled={
                                new Date(a.appointment_time) < new Date()
                              }
                            >
                              Đã hủy
                            </option>
                            <option
                              value="completed"
                              disabled={
                                a.status !== "in_progress" || !a.mentorJoined
                              }
                            >
                              Hoàn thành
                            </option>
                          </select>
                        ) : (
                          <span
                            style={{
                              color:
                                a.status === "confirmed"
                                  ? "green"
                                  : a.status === "in_progress"
                                  ? "orange"
                                  : a.status === "cancelled"
                                  ? "red"
                                  : a.status === "completed"
                                  ? "blue"
                                  : a.status === "missed"
                                  ? "firebrick"
                                  : "gray",
                            }}
                          >
                            {a.status === "pending"
                              ? "Đang chờ"
                              : a.status === "confirmed"
                              ? "Đã xác nhận"
                              : a.status === "in_progress"
                              ? "Đang diễn ra"
                              : a.status === "cancelled"
                              ? "Đã hủy"
                              : a.status === "completed"
                              ? "Hoàn thành"
                              : a.status === "missed"
                              ? "Bị lỡ hẹn"
                              : "Không rõ"}
                          </span>
                        )}
                        <div className="mt-2">
                          {" "}
                          {a.rescheduleCount > 0 && (
                            <small className="text-muted fst-italic">
                              Đã dời lịch {a.rescheduleCount} lần{" "}
                              <i className="bi bi-info-circle"></i>
                            </small>
                          )}
                        </div>
                      </td>
                      <td className="text-center">
                        <div className="mb-3">
                          {Array.isArray(a.feedbacks) ? (
                            (() => {
                              const studentFeedbacks = a.feedbacks.filter(
                                (fb) => fb.type === "student_to_mentor"
                              );
                              return studentFeedbacks.length > 0 ? (
                                <>
                                  <div className="fw-bold text-success mb-2">
                                    Phản hồi từ sinh viên
                                  </div>
                                  {studentFeedbacks.map((fb) => (
                                    <div
                                      key={fb.id}
                                      className="p-2 mb-2 border border-success-subtle rounded-3 shadow-sm bg-light"
                                    >
                                      <div className="d-flex justify-content-between align-items-center">
                                        <small className="fw-semibold text-dark">
                                          {fb.participant?.student?.user
                                            ?.fullname || "Sinh viên"}
                                        </small>
                                        {fb.rating && (
                                          <small className="text-warning d-flex align-items-center gap-1">
                                            <i className="bi bi-star-fill"></i>
                                            {fb.rating}/5
                                          </small>
                                        )}
                                      </div>
                                      <hr className="my-1" />
                                      <small className="text-secondary fst-italic">
                                        Nhận xét:{" "}
                                        {fb.note ||
                                          "Không có nội dung phản hồi"}
                                      </small>
                                    </div>
                                  ))}
                                </>
                              ) : (
                                <small className="text-muted fst-italic">
                                  Chưa có phản hồi từ sinh viên
                                </small>
                              );
                            })()
                          ) : (
                            <small className="text-muted fst-italic">
                              Chưa có phản hồi
                            </small>
                          )}
                        </div>

                        <hr className="my-2 border border-secondary-subtle" />

                        <div>
                          {Array.isArray(a.feedbacks) ? (
                            (() => {
                              const mentorFeedbacks = a.feedbacks.filter(
                                (fb) => fb.type === "mentor_to_student"
                              );
                              return mentorFeedbacks.length > 0 ? (
                                <>
                                  <div className="fw-bold text-primary mb-2">
                                    Phản hồi từ cố vấn
                                  </div>
                                  {mentorFeedbacks.map((fb) => (
                                    <div
                                      key={fb.id}
                                      className="p-2 mb-2 border border-secondary-subtle rounded-3 shadow-sm bg-light"
                                    >
                                      <div className="mb-1">
                                        <small className="fw-semibold text-dark">
                                          Sinh viên được đánh giá:&nbsp;
                                          {fb.participant?.student?.user
                                            ?.fullname || "Không xác định"}
                                        </small>
                                      </div>
                                      {fb.evaluation && (
                                        <small className="d-block">
                                          <strong>Đánh giá:</strong>{" "}
                                          {fb.evaluation}
                                        </small>
                                      )}
                                      <hr className="my-1" />
                                      <small className="text-secondary fst-italic">
                                        Nhận xét:{" "}
                                        {fb.note ||
                                          "Không có nội dung phản hồi"}
                                      </small>
                                    </div>
                                  ))}
                                </>
                              ) : (
                                <small className="text-muted fst-italic">
                                  Chưa có phản hồi từ cố vấn
                                </small>
                              );
                            })()
                          ) : (
                            <small className="text-muted fst-italic">
                              Chưa có phản hồi
                            </small>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap align-items-center justify-content-center gap-1">
                          {(() => {
                            const now = new Date();
                            const start = new Date(a.appointment_time);
                            const isPast = start < now;

                            return (
                              <>
                                <button
                                  className="btn btn-sm btn-outline-primary "
                                  disabled={isPast}
                                  style={{
                                    opacity: isPast ? 0.5 : 1,
                                    pointerEvents: isPast ? "none" : "auto",
                                  }}
                                  onClick={() => {
                                    if (!isPast) {
                                      setFormData({ ...a });
                                      setShowFormModal(true);
                                    }
                                  }}
                                >
                                  <i className="bi bi-pencil-square"></i> Sửa
                                </button>

                                {[
                                  "confirmed",
                                  "in_progress",
                                  "completed",
                                ].includes(a.status) && (
                                  <>
                                    {a.method?.toLowerCase() === "online" &&
                                      a.meetingLink && (
                                        <button
                                          className={`btn btn-sm ${
                                            a.mentorJoined
                                              ? "btn-success"
                                              : "btn-outline-success"
                                          } `}
                                          onClick={() => {
                                            if (a.status !== "completed") {
                                              window.open(
                                                a.meetingLink,
                                                "_blank"
                                              );

                                              setTimeout(
                                                () => handleJoinMeeting(a),
                                                1000
                                              );
                                            }
                                          }}
                                          disabled={
                                            a.status === "completed" ||
                                            a.mentorJoined ||
                                            now < start ||
                                            now - start > 1 * 60 * 1000
                                          }
                                          style={{
                                            opacity:
                                              a.status === "completed"
                                                ? 0.5
                                                : 1,
                                            pointerEvents:
                                              a.status === "completed"
                                                ? "none"
                                                : "auto",
                                          }}
                                          title={
                                            a.status === "completed"
                                              ? "Buổi cố vấn đã hoàn thành"
                                              : now < start
                                              ? "Chưa tới giờ hẹn, không thể tham gia"
                                              : now - start > 1 * 60 * 1000
                                              ? "Buổi họp đã qua, không thể tham gia"
                                              : a.mentorJoined
                                              ? "Đã tham gia buổi họp"
                                              : "Tham gia họp"
                                          }
                                        >
                                          <i className="bi bi-camera-video me-1"></i>
                                          {a.mentorJoined
                                            ? "Đã tham gia"
                                            : "Tham gia họp"}
                                        </button>
                                      )}

                                    {a.method?.toLowerCase() === "offline" &&
                                      ["in_progress", "completed"].includes(
                                        a.status
                                      ) && (
                                        <button
                                          className={`btn btn-sm ${
                                            a.mentorJoined
                                              ? "btn-success"
                                              : "btn-outline-success"
                                          }`}
                                          onClick={() => {
                                            if (a.status !== "completed")
                                              handleJoinMeeting(a);
                                          }}
                                          disabled={
                                            a.status === "completed" ||
                                            a.mentorJoined
                                          }
                                          style={{
                                            opacity:
                                              a.status === "completed"
                                                ? 0.5
                                                : 1,
                                            pointerEvents:
                                              a.status === "completed"
                                                ? "none"
                                                : "auto",
                                          }}
                                          title={
                                            a.status === "completed"
                                              ? "Buổi cố vấn đã hoàn thành"
                                              : a.mentorJoined
                                              ? "Đã tham gia buổi họp"
                                              : "Tham gia họp"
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

                                <button
                                  className="btn btn-sm btn-outline-info"
                                  title="Đánh giá sinh viên"
                                  disabled={a.status !== "completed"}
                                  onClick={() => {
                                    setCurrentAppointmentId(a.id);
                                    setStudentsInModal(a.participants || []);
                                    setShowFeedbackModal(true);
                                  }}
                                >
                                  <i className="bi bi-chat-square-text"></i>{" "}
                                  Đánh giá
                                </button>
                                {a.status === "completed" && (
                                  <button
                                    className="btn btn-sm btn-outline-warning"
                                    title="Viết tóm tắt buổi gặp"
                                    onClick={() => handleUpdateSummary(a)}
                                  >
                                    <i className="bi bi-journal-text"></i>
                                    {""}
                                    Tổng kết
                                  </button>
                                )}

                                {a.participants?.filter(
                                  (p) => p.status === "confirmed"
                                ).length > 0 && (
                                  <button
                                    className="btn btn-sm btn-outline-secondary"
                                    title="Xem danh sách sinh viên đã xác nhận"
                                    onClick={() => {
                                      setCurrentParticipants(
                                        a.participants.filter(
                                          (p) => p.status === "confirmed"
                                        )
                                      );
                                      setShowParticipantsModal(true);
                                    }}
                                  >
                                    <i className="bi bi-person-lines-fill"></i>{" "}
                                    {}
                                    Chi tiết
                                  </button>
                                )}
                              </>
                            );
                          })()}
                        </div>
                        <div
                          className="mt-1"
                          style={{ fontSize: "12px", color: "#555" }}
                        >
                          {a.participants
                            ? `${
                                a.participants.filter(
                                  (p) => p.status === "confirmed"
                                ).length
                              } / ${
                                a.participants.length
                              } sinh viên đã xác nhận`
                            : "0 sinh viên đã xác nhận"}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="text-center">
                      Không có buổi cố vấn nào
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

        <FormModal
          show={showFormModal}
          onHide={resetForm}
          students={students}
          formData={formData}
          setFormData={setFormData}
          role={role}
          editId={formData.id}
          handleSubmit={(e) => {
            e.preventDefault();
            formData.id ? handleEdit() : handleAdd();
          }}
          handleChange={handleChange}
          errors={errors}
          submitting={submitting}
          successMessage={successMessage}
          setSuccessMessage={setSuccessMessage}
          errorMessage={errorMessage}
          setErrorMessage={setErrorMessage}
        />

        {showFeedbackModal && (
          <FeedbackModal
            show={showFeedbackModal}
            onHide={() => setShowFeedbackModal(false)}
            feedbackData={currentFeedbackData}
            setFeedbackData={setCurrentFeedbackData}
            students={studentsInModal}
            handleSubmit={handleAddFeedback}
            currentAppointmentId={currentAppointmentId}
          />
        )}
        <Modal
          show={showParticipantsModal}
          onHide={() => setShowParticipantsModal(false)}
          size="lg"
          centered
        >
          <Modal.Header closeButton>
            <Modal.Title>Sinh viên đã xác nhận</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {currentParticipants.length > 0 ? (
              <table className="table table-bordered table-sm text-center">
                <thead className="table-success">
                  <tr>
                    <th>MSSV</th>
                    <th>Họ tên</th>
                    <th>Email</th>
                    <th>SĐT</th>
                  </tr>
                </thead>
                <tbody>
                  {currentParticipants.map((p) => (
                    <tr key={p.id}>
                      <td>{p.student.id}</td>
                      <td>{p.student.user.fullname}</td>
                      <td>{p.student.user.email}</td>
                      <td>{p.student.user.phone || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-center">Chưa có sinh viên nào xác nhận</p>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="secondary"
              onClick={() => setShowParticipantsModal(false)}
            >
              Đóng
            </Button>
          </Modal.Footer>
        </Modal>
        <Modal
          show={showMeetingLinkModal}
          onHide={() => {
            setShowMeetingLinkModal(false);
            Swal.fire({
              title: "Buổi cố vấn online chưa bắt đầu",
              text: "Bạn cần nhập link họp để bắt đầu buổi cố vấn.",
              icon: "info",
              confirmButtonText: "Đã hiểu",
            });
          }}
          centered
        >
          <Modal.Header closeButton>
            <Modal.Title>Nhập link buổi cố vấn online</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="mb-3">
              <label className="form-label fw-semibold">
                Link buổi họp (Google Meet, Zoom...)
              </label>
              <input
                type="text"
                className="form-control"
                value={newMeetingLink}
                onChange={(e) => setNewMeetingLink(e.target.value)}
                placeholder="https://meet.google.com/..."
              />
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="success"
              onClick={async () => {
                if (!newMeetingLink.trim()) {
                  Swal.fire(
                    "Thiếu link!",
                    "Vui lòng nhập đường dẫn meeting.",
                    "warning"
                  );
                  return;
                }

                const urlPattern =
                  /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w._~:/?#[\]@!$&'()*+,;=%]*)?$/;
                if (!urlPattern.test(newMeetingLink.trim())) {
                  Swal.fire(
                    "Link không hợp lệ!",
                    "Vui lòng nhập đường dẫn hợp lệ.",
                    "error"
                  );
                  return;
                }

                try {
                  await axios.put(
                    `http://localhost:8080/api/appointment/${currentAppointmentForLink.id}`,
                    { meetingLink: newMeetingLink },
                    { headers: { Authorization: `Bearer ${token}` } }
                  );

                  await axios.put(
                    `http://localhost:8080/api/appointment/${currentAppointmentForLink.id}`,
                    { status: "confirmed" },
                    { headers: { Authorization: `Bearer ${token}` } }
                  );

                  Swal.fire(
                    "Thành công!",
                    "Buổi cố vấn online đã bắt đầu.",
                    "success"
                  );
                  setShowMeetingLinkModal(false);
                  setNewMeetingLink("");
                  fetchAppointments();
                } catch (err) {
                  Swal.fire(
                    "Lỗi!",
                    err.response?.data?.message ||
                      "Không thể lưu link meeting.",
                    "error"
                  );
                }
              }}
            >
              Lưu
            </Button>
          </Modal.Footer>
        </Modal>
        <Modal
          show={showRescheduleForm}
          onHide={() => setShowRescheduleForm(false)}
          centered
        >
          <Modal.Header closeButton>
            <Modal.Title>Dời lịch hẹn</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="mb-3">
              <label className="form-label fw-semibold">Thời gian mới:</label>
              <input
                type="datetime-local"
                className="form-control"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Lý do dời lịch:</label>
              <textarea
                className="form-control"
                rows="3"
                placeholder="Nhập lý do thay đổi lịch hẹn..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
              ></textarea>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <button
              className="btn btn-secondary"
              onClick={() => setShowRescheduleForm(false)}
            >
              Hủy
            </button>
            <button className="btn btn-success" onClick={confirmReschedule}>
              Xác nhận dời
            </button>
          </Modal.Footer>
        </Modal>
      </div>
    </>
  );
}

export default MentorSession;
