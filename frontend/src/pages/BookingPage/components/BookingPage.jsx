import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import "./BookingPage.css";
import { UserContext } from "../../../utils/Context";

export default function BookingPage() {
  const { currentUser } = useContext(UserContext);
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const mentorIdFromUrl = queryParams.get("mentorId");
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    topic: "",
    advisor: mentorIdFromUrl || "",
    date: "",
    time: "",
    note: "",
    scheduleId: "",
    method: "",
  });

  const [availableSchedules, setAvailableSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedMentorName, setSelectedMentorName] = useState("");

  useEffect(() => {
    const fetchMentorDetails = async () => {
      if (!mentorIdFromUrl) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const res = await axios.get(
          `http://localhost:8080/api/mentor/${mentorIdFromUrl}`
        );
        if (res.data.success && res.data.data) {
          setSelectedMentorName(res.data.data.user.fullname);
        } else {
          setErrorMessage("Không tìm thấy thông tin cố vấn.");
        }
      } catch (err) {
        console.error("Lỗi tải thông tin mentor:", err);
        setErrorMessage("Không thể tải thông tin cố vấn.");
      } finally {
        setLoading(false);
      }
    };
    fetchMentorDetails();
  }, [mentorIdFromUrl]);

  useEffect(() => {
    if (mentorIdFromUrl) {
      setFormData((prev) => ({
        ...prev,
        advisor: mentorIdFromUrl,
        date: "",
        time: "",
        scheduleId: "",
        method: "",
      }));
      fetchAvailableSchedules(mentorIdFromUrl);
    }
  }, [mentorIdFromUrl]);

  const fetchAvailableSchedules = async (mentorId) => {
    try {
      setLoading(true);
      setAvailableSchedules([]);
      const res = await axios.get(
        `http://localhost:8080/api/schedule/${mentorId}`
      );
      if (res.data.success) {
        const now = new Date();
        const futureSchedules = res.data.data.filter((s) => {
          const start = new Date(s.start_time);
          return start >= now;
        });
        setAvailableSchedules(futureSchedules);
      }
    } catch (err) {
      console.error("Lỗi tải lịch trống của mentor:", err);
      setErrorMessage("Không thể tải lịch trống của cố vấn.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMessage("");
  };

  const handleScheduleSelect = (e) => {
    const scheduleId = e.target.value;
    const selected = availableSchedules.find(
      (s) => s.id === parseInt(scheduleId)
    );
    if (!selected) return;

    const start = new Date(selected.start_time);
    const date = start.toLocaleDateString("vi-VN");
    const time = start.toTimeString().slice(0, 5);

    setFormData((prev) => ({
      ...prev,
      scheduleId: selected.id,
      date,
      time,
    }));
  };

  const resetForm = () => {
    setFormData({
      topic: "",
      advisor: mentorIdFromUrl || "",
      date: "",
      time: "",
      note: "",
      scheduleId: "",
      method: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!currentUser) {
      setErrorMessage("Bạn cần đăng nhập trước khi đặt lịch!");
      return;
    }

    const { topic, advisor, date, time, method, scheduleId, note } = formData;
    if (!topic || !advisor || !date || !time || !method || !scheduleId) {
      setErrorMessage("Vui lòng điền đầy đủ thông tin!");
      return;
    }

    setSubmitting(true);
    try {
      const token =
        currentUser?.token || JSON.parse(localStorage.getItem("user"))?.token;
      if (!token) {
        setErrorMessage("Không tìm thấy token, vui lòng đăng nhập lại!");
        return;
      }

      const connectionRes = await axios.get(
        "http://localhost:8080/api/connection",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const connection = connectionRes.data?.data?.find(
        (c) => c.mentorId === parseInt(advisor) && c.status === "accepted"
      );

      if (!connection) {
        setErrorMessage("Bạn chưa có kết nối được chấp nhận với mentor này!");
        return;
      }

      const [day, month, year] = date.split("/");
      const isoDate = `${year}-${month}-${day}`;
      const appointmentDateTime = `${isoDate}T${time}:00`;

      const payload = {
        connectionId: connection.id,
        appointment_time: appointmentDateTime,
        note,
        topic,
        scheduleId,
        method: method.toLowerCase(),
      };

      const res = await axios.post(
        "http://localhost:8080/api/appointment",
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setSuccessMessage("Đặt lịch thành công!");
        resetForm();
        navigate("/booking-history");
      } else {
        setErrorMessage(res.data.message || "Đặt lịch thất bại!");
      }
    } catch (err) {
      console.error("Lỗi đặt lịch:", err.response?.data || err.message);
      setErrorMessage(
        err.response?.data?.message || "Có lỗi xảy ra khi đặt lịch!"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    );

  return (
    <div className="container py-5">
      <h2 className="fw-bold mb-4">Đặt lịch tư vấn</h2>

      {successMessage && (
        <div className="alert alert-success">{successMessage}</div>
      )}
      {errorMessage && <div className="alert alert-danger">{errorMessage}</div>}

      <form onSubmit={handleSubmit} className="row g-4">
        <div className="col-md-6">
          <label className="form-label fw-semibold">Chủ đề tư vấn</label>
          <select
            className="form-select form-select-lg rounded-3"
            name="topic"
            value={formData.topic}
            onChange={handleChange}
          >
            <option value="">-- Chọn chủ đề --</option>
            <option value="Đăng ký môn học">Đăng ký môn học</option>
            <option value="Định hướng nghề nghiệp">
              Định hướng nghề nghiệp
            </option>
            <option value="Học bổng & cơ hội trao đổi">
              Học bổng & cơ hội trao đổi
            </option>
            <option value="Kỹ năng học tập">Kỹ năng học tập</option>
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold">Cố vấn</label>
          <input
            type="text"
            className="form-control form-control-lg rounded-3"
            value={selectedMentorName || "Đang tải..."}
            readOnly
          />
        </div>

        <div className="col-12">
          <label className="form-label fw-semibold">
            Chọn thời gian tư vấn
          </label>
          <select
            className="form-select form-select-lg rounded-3"
            name="scheduleId"
            value={formData.scheduleId}
            onChange={handleScheduleSelect}
          >
            <option value="">-- Chọn ngày và giờ tư vấn --</option>
            {availableSchedules.map((schedule) => {
              const start = new Date(schedule.start_time);
              const end = new Date(schedule.end_time);

              const formattedDate = start.toLocaleDateString("vi-VN", {
                weekday: "long",
                year: "numeric",
                month: "numeric",
                day: "numeric",
              });

              const startTime = start.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              });

              const endTime = end.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <option key={schedule.id} value={schedule.id}>
                  {`${formattedDate} — ${startTime} đến ${endTime}`}
                </option>
              );
            })}
          </select>

          {availableSchedules.length === 0 && !loading && (
            <p className="text-muted mt-2">
              Cố vấn này hiện không có lịch trống.
            </p>
          )}
        </div>

        <div className="col-12">
          <label className="form-label fw-semibold">Phương thức</label>
          <select
            className="form-select form-select-lg rounded-3"
            name="method"
            value={formData.method}
            onChange={handleChange}
          >
            <option value="">-- Chọn phương thức --</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
          </select>
        </div>

        <div className="col-12">
          <label className="form-label fw-semibold">Ghi chú</label>
          <textarea
            className="form-control rounded-3"
            rows="3"
            placeholder="Thêm ghi chú cho cố vấn..."
            name="note"
            value={formData.note}
            onChange={handleChange}
          ></textarea>
        </div>

        <div className="d-grid mt-4">
          <button
            type="submit"
            className="btn btn-success btn-lg rounded-3"
            disabled={submitting || !formData.scheduleId}
          >
            {submitting ? "Đang gửi..." : "Xác nhận đặt lịch"}
          </button>
        </div>
      </form>
    </div>
  );
}
