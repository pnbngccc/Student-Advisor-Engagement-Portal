import { useEffect, useState } from "react";

export function FormModal({
  show,
  onHide,
  formData,
  setFormData,
  handleSubmit,
  editId,
  role,
  students,
  successMessage,
  setSuccessMessage,
  errorMessage,
  setErrorMessage,
}) {
  const getMinDateTime = () => {
    const now = new Date();

    now.setMinutes(now.getMinutes());
    now.setSeconds(0);
    now.setMilliseconds(0);

    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, "0");
    const day = now.getDate().toString().padStart(2, "0");
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [minDateTime, setMinDateTime] = useState("");

  useEffect(() => {
    setMinDateTime(getMinDateTime());

    const interval = setInterval(() => {
      setMinDateTime(getMinDateTime());
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, []);
  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          {editId ? "Chỉnh sửa buổi cố vấn" : "Thêm buổi cố vấn"}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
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
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold">Chủ đề</label>
            <input
              type="text"
              className="form-control"
              value={formData.topic}
              onChange={(e) =>
                setFormData({ ...formData, topic: e.target.value })
              }
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Thời gian</label>
            {!editId ? (
             
              <input
                type="datetime-local"
                className="form-control"
                min={minDateTime}
              
                value={formData.appointment_time}
                onChange={(e) =>
                  setFormData({ ...formData, appointment_time: e.target.value })
                }
                required
              />
            ) : (
              
              <div className="text-secondary">
               
                <input
                  className="form-control"
                  type="text"
                  disabled
                  style={{ backgroundColor: "#e9ecef" }} 
                  value={
                    formData.appointment_time
                      ? new Date(formData.appointment_time).toLocaleString(
                          "vi-VN"
                        )
                      : "Chưa xác định"
                  }
                  readOnly
                />
                <div className="small mt-1 text-muted fst-italic">
                  * Để đổi giờ, hãy dùng nút <strong>"Dời lịch"</strong> ở màn
                  hình danh sách.
                </div>
              </div>
            )}
          </div>

          {formData.method === "offline" && (
            <div className="mb-3">
              <label className="form-label fw-semibold">Địa điểm</label>
              <input
                type="text"
                className="form-control"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
                required
              />
            </div>
          )}

          <div className="mb-3">
            <label className="form-label fw-semibold">Hình thức</label>
            <select
              className="form-select"
              value={formData.method}
              onChange={(e) =>
                setFormData({ ...formData, method: e.target.value })
              }
              required
            >
              <option value="offline">Offline</option>
              <option value="online">Online</option>
            </select>
          </div>

          <div className="mb-3">
            {formData.method === "offline" && (
              <>
                <label className="form-label fw-semibold">
                  Phòng gặp trực tiếp
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.meetingLink || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, meetingLink: e.target.value })
                  }
                  placeholder="VD: Phòng A201, cơ sở chính"
                  required
                />
              </>
            )}
          </div>

          {role === "mentor" && (
            <div className="mb-3">
              <label className="form-label fw-semibold">
                Chọn sinh viên tham gia
              </label>
              <select
                multiple
                className="form-select"
                value={formData.participants}
                onChange={(e) => {
                  const selected = Array.from(
                    e.target.selectedOptions,
                    (opt) => opt.value
                  );
                  setFormData({ ...formData, participants: selected });
                }}
                required
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.user?.fullname || "Chưa có tên"}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="mb-3">
            <label className="form-label fw-semibold">Ghi chú</label>
            <textarea
              className="form-control"
              rows="3"
              value={formData.note}
              onChange={(e) =>
                setFormData({ ...formData, note: e.target.value })
              }
              required
            ></textarea>
          </div>

          <div className="d-flex justify-content-end mt-3">
            <button
              type="button"
              className="btn btn-outline-secondary me-2"
              onClick={onHide}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-success">
              {editId ? "Cập nhật" : "Tạo mới"}
            </button>
          </div>
        </form>
      </Modal.Body>
    </Modal>
  );
}

import { Modal, Button, Form } from "react-bootstrap";

// export function FeedbackModal({
//   show,
//   onHide,
//   students,
//   feedbackData,
//   setFeedbackData,
//   handleSubmit,
// }) {
//   return (
//     <Modal show={show} onHide={onHide} centered>
//       <Modal.Header closeButton>
//         <Modal.Title>Đánh giá sinh viên</Modal.Title>
//       </Modal.Header>
//       <Modal.Body>
//         <Form
//           onSubmit={(e) => {
//             e.preventDefault();
//             handleSubmit(feedbackData);
//           }}
//         >
//           <Form.Group className="mb-3">
//             <Form.Label>Sinh viên</Form.Label>
//             <Form.Select
//               value={feedbackData.participantId || ""}
//               onChange={(e) =>
//                 setFeedbackData({
//                   ...feedbackData,
//                   participantId: e.target.value,
//                 })
//               }
//               required
//             >
//               <option value="">Chọn sinh viên</option>
//               {students.map((s) => (
//                 <option key={s.id} value={s.id}>
//                   {s.student.user.fullname || "Chưa có tên"}
//                 </option>
//               ))}
//             </Form.Select>
//           </Form.Group>

//           <Form.Group className="mb-3">
//             <Form.Label>Đánh giá</Form.Label>
//             <Form.Select
//               value={feedbackData.evaluation || ""}
//               onChange={(e) =>
//                 setFeedbackData({ ...feedbackData, evaluation: e.target.value })
//               }
//               required
//             >
//               <option value="">Chọn đánh giá</option>
//               <option value="excellent">Xuất sắc</option>
//               <option value="good">Tốt</option>
//               <option value="average">Trung bình</option>
//               <option value="poor">Kém</option>
//             </Form.Select>
//           </Form.Group>

//           <Form.Group className="mb-3">
//             <Form.Label>Ghi chú</Form.Label>
//             <Form.Control
//               as="textarea"
//               rows={3}
//               value={feedbackData.note || ""}
//               onChange={(e) =>
//                 setFeedbackData({ ...feedbackData, note: e.target.value })
//               }
//             />
//           </Form.Group>

//           <div className="d-flex justify-content-end">
//             <Button variant="secondary" className="me-2" onClick={onHide}>
//               Hủy
//             </Button>
//             <Button type="submit" variant="success">
//               Lưu đánh giá
//             </Button>
//           </div>
//         </Form>
//       </Modal.Body>
//     </Modal>
//   );
// }

export function FeedbackModal({
  show,
  onHide,
  students,

  handleSubmit,
  currentAppointmentId,
}) {
  const [localData, setLocalData] = useState({
    participantId: "",
    evaluation: "",
    note: "",
  });

  useEffect(() => {
    setLocalData({ participantId: "", evaluation: "", note: "" });
  }, [show, currentAppointmentId]);

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Đánh giá sinh viên</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit({ ...localData });
          }}
        >
          <Form.Group className="mb-3">
            <Form.Label>Sinh viên</Form.Label>
            <Form.Select
              value={localData.participantId}
              onChange={(e) =>
                setLocalData({ ...localData, participantId: e.target.value })
              }
              required
            >
              <option value="">Chọn sinh viên</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.student.user.fullname || "Chưa có tên"}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Đánh giá</Form.Label>
            <Form.Select
              value={localData.evaluation}
              onChange={(e) =>
                setLocalData({ ...localData, evaluation: e.target.value })
              }
              required
            >
              <option value="">Chọn đánh giá</option>
              <option value="excellent">Xuất sắc</option>
              <option value="good">Tốt</option>
              <option value="average">Trung bình</option>
              <option value="poor">Kém</option>
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Ghi chú</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={localData.note}
              onChange={(e) =>
                setLocalData({ ...localData, note: e.target.value })
              }
            />
          </Form.Group>

          <div className="d-flex justify-content-end">
            <Button variant="secondary" className="me-2" onClick={onHide}>
              Hủy
            </Button>
            <Button type="submit" variant="success">
              Lưu đánh giá
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  );
}
