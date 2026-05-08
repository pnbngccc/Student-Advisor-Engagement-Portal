import { useContext } from "react";
import { UserContext } from "../../utils/Context";
import "./CTA.css";
import { useNavigate } from "react-router-dom";

export default function CallToAction() {
  const { currentUser } = useContext(UserContext);
  const navigate = useNavigate();

  const handleNavigate = () => {
    navigate("/");
  };
  return (
    <section className="py-5">
      <div className="container">
        <div className="cta text-center">
          <h3 className="fw-bold display-5 mb-3">
            {" "}
            Chào mừng, sinh viên {currentUser?.fullname}!
          </h3>
          <p
            className="lead mb-4"
            style={{ maxWidth: "600px", margin: "0 auto" }}
          >
            Quản lý tiến trình học tập của bạn, kết nối với cố vấn học tập và
            xem lịch hẹn đã được lên lịch. Hãy bắt đầu khám phá các tính năng.
          </p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <button
              className="btn btn-light btn-lg shadow-soft"
              onClick={handleNavigate}
            >
              Khám phá ngay
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
