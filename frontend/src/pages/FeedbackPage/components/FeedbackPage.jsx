import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "./FeedbackPage.css";

function FeedbackPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [mentorName, setMentorName] = useState("");
  const [topic, setTopic] = useState("");
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [participantId, setParticipantId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

 

  useEffect(() => {
    const fetchAppointmentInfo = async () => {
      try {
        const token = localStorage.getItem("token");
        const user = JSON.parse(localStorage.getItem("user")); 

        
        const res = await axios.get(
          `http://localhost:8080/api/appointment/${id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const appointment = res.data.data;
        setTopic(appointment.topic || "Không có thông tin");

       
        let mentorFullname = "Không rõ";

        if (appointment.type === "mentor_session") {
          mentorFullname = appointment.connection?.mentor?.user?.fullname;
        } else if (appointment.type === "student_request") {
        
          mentorFullname = appointment.schedule?.mentor?.user?.fullname;
        }

       
        setMentorName(mentorFullname || "Chưa có cố vấn");

       

        if (appointment.type === "student_request") {
          
          setParticipantId(null);

        
          if (appointment.userId !== user.id) {
            setErrorMessage("Bạn không có quyền đánh giá buổi này.");
            return;
          }
        } else {
          const studentId = user.student?.id;
          const participant = appointment.participants?.find(
            (p) => p.studentId === studentId
          );

          if (!participant) {
            console.warn("User không có trong danh sách tham gia");
            setErrorMessage("Bạn không tham gia buổi này.");
            return;
          }
          setParticipantId(participant.id);
        }
      } catch (err) {
        console.error("Lỗi khi lấy dữ liệu:", err);
        setErrorMessage("Lỗi tải dữ liệu.");
      } finally {
        setLoading(false);
      }
    };

    fetchAppointmentInfo();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Gửi đánh giá, rating:", rating, "note:", note);

    if (!rating) {
      setErrorMessage("Vui lòng chọn số sao đánh giá!");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      console.log("Token lấy từ localStorage:", token);

      if (!token) {
        setErrorMessage("Bạn chưa đăng nhập!");
        return;
      }

      const res = await axios.post(
        "http://localhost:8080/api/feedback",
        {
          appointmentId: id,
          rating,
          participantId,
          note,
          type: "student_to_mentor",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      console.log("Backend trả về khi gửi feedback:", res.data);

      if (res.data.success) {
        setSubmitted(true);
        setErrorMessage("");
        setTimeout(() => navigate("/"), 1500);
      } else {
        setErrorMessage(res.data.message);
      }
    } catch (err) {
      console.error("Lỗi khi gửi đánh giá:", err);

      if (err.response && err.response.data && err.response.data.message) {
        setErrorMessage(err.response.data.message);
      } else {
        setErrorMessage("Đã xảy ra lỗi khi gửi đánh giá. Vui lòng thử lại.");
      }
    }
  };

  if (loading) return <div className="text-center mt-5">Đang tải...</div>;

  if (submitted)
    return (
      <div className="text-center mt-5 text-success fw-bold">
        Cảm ơn bạn đã gửi đánh giá cho buổi cố vấn!
      </div>
    );

  return (
    <div className="container py-5 min-height-100">
      <div className="card shadow p-4 mx-auto" style={{ maxWidth: "600px" }}>
        <h3 className="text-center mb-3">Đánh giá buổi cố vấn</h3>
        <p>
          <strong>Cố vấn:</strong> {mentorName || "Không rõ"}
          <br />
          <strong>Chủ đề:</strong> {topic || "Không có thông tin"}
        </p>

        {errorMessage && (
          <div className="alert alert-danger text-center">{errorMessage}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3 text-center">
            <strong>Chọn số sao:</strong>
            <div className="star-rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`star ${rating >= star ? "selected" : ""}`}
                  onClick={() => setRating(star)}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Nhận xét (tùy chọn):</label>
            <textarea
              className="form-control"
              rows="4"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Hãy chia sẻ cảm nhận của bạn về buổi cố vấn..."
            ></textarea>
          </div>

          <div className="text-center">
            <button type="submit" className="btn btn-success px-4">
              Gửi đánh giá
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default FeedbackPage;
