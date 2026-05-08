import { useState, useEffect, useContext } from "react";
import { Calendar, momentLocalizer, Views } from "react-big-calendar";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import axios from "axios";
import { UserContext } from "../../../../utils/Context";
import Hero from "../../../../components/Hero/Hero";
import mentorHero from "../../../../assets/image/mentor-hero.png";
import { Modal } from "react-bootstrap";

const localizer = momentLocalizer(moment);

export default function SchedulePage() {
  const [events, setEvents] = useState([]);
  const [view, setView] = useState(Views.MONTH);
  const [date, setDate] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    date: "",
    start_time: "",
    end_time: "",
    status: "available",
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { currentUser } = useContext(UserContext);

  const mentorId =
    currentUser?.mentor?.id ||
    JSON.parse(localStorage.getItem("user"))?.mentor?.id ||
    null;

  useEffect(() => {
    if (mentorId) fetchSchedules();
  }, [mentorId]);

  useEffect(() => {
    if (successMessage || errorMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
        setErrorMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, errorMessage]);

  const fetchSchedules = async () => {
    if (!mentorId) return;
    try {
      const res = await axios.get(
        `http://localhost:8080/api/schedule/${mentorId}`
      );

      if (res.data.success) {
        const activeSchedules = res.data.data.filter((item) => !item.isDeleted);

        const formatted = activeSchedules.map((item) => {
          const startDate = moment(item.start_time).toDate();
          let endDate = moment(item.end_time).toDate();

          if (!moment(startDate).isSame(moment(endDate), "day")) {
            endDate = moment(startDate).endOf("day").toDate();
          }

          return {
            id: item.id,
            title:
              item.status === "available"
                ? "Còn trống"
                : item.status === "booked"
                ? "Đã đặt"
                : "Bận",
            start: startDate,
            end: endDate,
            status: item.status,
          };
        });

        setEvents(formatted);
      }
    } catch (err) {
      console.error("Error fetching schedules:", err);
    }
  };
  const resetFormAndHide = () => {
    setFormData({
      date: "",
      start_time: "",
      end_time: "",
      status: "available",
    });
    setEditMode(false);
    setCurrentId(null);
    setShowForm(false);
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleSelectSlot = ({ start, end }) => {
    setShowForm(true);
    setEditMode(false);

    const startTime = moment(start).format("HH:mm");
    let endTime = moment(end).format("HH:mm");

    const duration = moment(end).diff(moment(start), "minutes");
    if (duration < 90) {
      endTime = moment(start).add(90, "minutes").format("HH:mm");
    }

    setFormData({
      date: moment(start).format("YYYY-MM-DD"),
      start_time: startTime,
      end_time: endTime,
      status: "available",
    });
    setErrorMessage("");
  };
  const handleSelectEvent = (event) => {
    if (event.status === "booked" || event.status === "unavailable") {
      setErrorMessage("Không thể chỉnh sửa lịch đã đặt hoặc không khả dụng!");
      return;
    }

    setShowForm(true);
    setEditMode(true);
    setCurrentId(event.id);
    setFormData({
      date: moment(event.start).format("YYYY-MM-DD"),
      start_time: moment(event.start).format("HH:mm"),
      end_time: moment(event.end).format("HH:mm"),
      status: event.status,
    });
  };

  const validateForm = () => {
    if (
      !formData.date ||
      !formData.start_time ||
      !formData.end_time ||
      !formData.status
    ) {
      setErrorMessage("Vui lòng điền đầy đủ tất cả các trường!");
      return false;
    }

    const startDateTime = moment(`${formData.date} ${formData.start_time}`);
    const endDateTime = moment(`${formData.date} ${formData.end_time}`);

    if (!startDateTime.isValid() || !endDateTime.isValid()) {
      setErrorMessage("Ngày hoặc giờ không hợp lệ.");
      return false;
    }

    if (startDateTime.isSameOrAfter(endDateTime)) {
      setErrorMessage("Giờ kết thúc phải sau giờ bắt đầu.");
      return false;
    }

    if (!editMode && startDateTime.isBefore(moment())) {
      setErrorMessage("Không thể tạo lịch trong quá khứ.");
      return false;
    }

    setErrorMessage("");
    return true;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    if (!validateForm()) {
      setSubmitting(false);
      return;
    }

    try {
      const token =
        currentUser?.token || JSON.parse(localStorage.getItem("user"))?.token;

      const fullStart = moment(
        `${formData.date} ${formData.start_time}`
      ).format("YYYY-MM-DD HH:mm:ss");
      const fullEnd = moment(`${formData.date} ${formData.end_time}`).format(
        "YYYY-MM-DD HH:mm:ss"
      );

      const scheduleData = {
        date: formData.date,
        start_time: fullStart,
        end_time: fullEnd,
        status: formData.status,
      };

      let res;
      if (editMode) {
        res = await axios.put(
          `http://localhost:8080/api/schedule/${currentId}`,
          scheduleData,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } else {
        res = await axios.post(
          "http://localhost:8080/api/schedule",
          scheduleData,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }

      if (res.data.success) {
        setSuccessMessage(
          editMode ? "Cập nhật thành công!" : "Thêm lịch thành công!"
        );
        resetFormAndHide();
        fetchSchedules();
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Lỗi hệ thống");
    } finally {
      setSubmitting(false);
    }
  };
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "start_time") {
      const newEndTime = moment(value, "HH:mm")
        .add(90, "minutes")
        .format("HH:mm");
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        end_time: newEndTime,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setErrorMessage("");
  };
  const handleDelete = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa lịch này?")) return;
    try {
      const token =
        currentUser?.token || JSON.parse(localStorage.getItem("user"))?.token;

      if (!token) {
        setErrorMessage("Bạn cần đăng nhập để thực hiện chức năng này!");
        return;
      }

      const res = await axios.delete(
        `http://localhost:8080/api/schedule/${currentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.success) {
        setSuccessMessage("Đã xóa lịch thành công!");
        resetFormAndHide();
        fetchSchedules();
      } else {
        setErrorMessage(res.data.message || "Lỗi khi xóa lịch.");
      }
    } catch (err) {
      console.error("Error deleting schedule:", err.response?.data || err);
      setErrorMessage(
        `Lỗi khi xóa lịch: ${
          err.response?.data?.message || err.message || "Không xác định"
        }`
      );
    }
  };

  const eventStyleGetter = (event) => {
    let backgroundColor = "#bfbfbf";

    if (event.status === "available") {
      backgroundColor = "#28a745";
    } else if (event.status === "booked") {
      backgroundColor = "#dc3545";
    }

    return {
      style: {
        backgroundColor,
        color: "white",
        borderRadius: "4px",
        border: "none",
        padding: "2px 4px",
      },
    };
  };

  return (
    <>
      <Hero
        title="Sắp xếp lịch trống"
        subtitle="Chủ động sắp xếp lịch trống giúp sinh viên dễ dàng đặt buổi cố vấn phù hợp với thời gian của bạn"
        background={mentorHero}
      />
      <div className="container py-5">
        {successMessage && (
          <div
            className="alert alert-success alert-dismissible fade show"
            role="alert"
          >
            {successMessage}
            <button
              type="button"
              className="btn-close"
              onClick={() => setSuccessMessage("")}
              aria-label="Close"
            ></button>
          </div>
        )}
        {errorMessage && (
          <div
            className="alert alert-danger alert-dismissible fade show"
            role="alert"
          >
            {errorMessage}
            <button
              type="button"
              className="btn-close"
              onClick={() => setErrorMessage("")}
              aria-label="Close"
            ></button>
          </div>
        )}

        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          view={view}
          date={date}
          onView={setView}
          onNavigate={(newDate) => setDate(newDate)}
          views={[Views.MONTH, Views.WEEK, Views.DAY]}
          style={{ height: 600 }}
          eventPropGetter={eventStyleGetter}
          selectable
          onSelectEvent={handleSelectEvent}
          onSelectSlot={handleSelectSlot}
        />

        <Modal show={showForm} onHide={resetFormAndHide} centered>
          <Modal.Header closeButton>
            <Modal.Title>
              {editMode ? "Cập nhật lịch" : "Thêm lịch mới"}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {errorMessage && (
              <div className="alert alert-danger mb-3">{errorMessage}</div>
            )}
            <form onSubmit={handleSave}>
              <div className="mb-2">
                <label className="form-label fw-semibold">Ngày:</label>
                <input
                  type="date"
                  className="form-control"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="mb-2">
                <label className="form-label fw-semibold">Giờ bắt đầu:</label>
                <input
                  type="time"
                  className="form-control"
                  name="start_time"
                  value={formData.start_time}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="mb-2">
                <label className="form-label fw-semibold">Giờ kết thúc:</label>
                <input
                  type="time"
                  className="form-control"
                  name="end_time"
                  value={formData.end_time}
                  onChange={handleChange}
                  required
                />
                <small className="text-muted">
                  * Nếu khung giờ dài hơn 90 phút, hệ thống sẽ tự động chia
                  thành nhiều ca.
                </small>
              </div>

              <div className="d-flex justify-content-end gap-2">
                {editMode && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleDelete}
                    disabled={submitting}
                  >
                    Xóa
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={resetFormAndHide}
                  disabled={submitting}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={submitting}
                >
                  {submitting ? "Đang lưu..." : editMode ? "Cập nhật" : "Lưu"}
                </button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </div>
    </>
  );
}
