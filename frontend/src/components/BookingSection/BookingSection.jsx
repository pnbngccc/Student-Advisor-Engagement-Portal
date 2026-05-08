import { useNavigate } from "react-router-dom";
import "./BookSection.css";

export default function BookingSection() {
  const navigate = useNavigate();

  const handleNavigate = () => {
    navigate("/mentor-page");
  };

  return (
    <section className="py-5">
      <div className="container">
        <div className="row g-5 align-items-center">
         
          <div className="col-lg-7">
            <h2 className="fw-bold mb-3">Kết nối cố vấn nhanh chóng</h2>
            <p className="text-muted mb-4">
              Chỉ với <strong>3 bước</strong> đơn giản, bạn có thể kết nối và
              trao đổi với cố vấn phù hợp trước khi đặt lịch hẹn.
            </p>
            <ul className="list-unstyled ps-0">
              <li className="d-flex mb-3">
                <span className="step-badge-lg active me-3">1</span>
                <div>
                  <h6 className="fw-semibold mb-1">
                    Xác định nhu cầu cần hỗ trợ
                  </h6>
                  <small className="text-muted">
                    Làm rõ vấn đề bạn cần cố vấn hỗ trợ
                  </small>
                </div>
              </li>
              <li className="d-flex mb-3">
                <span className="step-badge-lg active me-3">2</span>
                <div>
                  <h6 className="fw-semibold mb-1">Kết nối cố vấn</h6>
                  <small className="text-muted">
                    Gửi yêu cầu đến cố vấn học tập và bắt đầu trao đổi
                  </small>
                </div>
              </li>
              <li className="d-flex">
                <span className="step-badge-lg muted me-3">3</span>
                <div>
                  <h6 className="fw-semibold mb-1">Hẹn lịch khi cần</h6>
                  <small className="text-muted">
                    Đặt lịch hẹn trực tiếp sau khi đã kết nối
                  </small>
                </div>
              </li>
            </ul>
          </div>

         
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm rounded-4 p-4 text-center">
              <h5 className="fw-bold mb-2">Kết nối ngay với CVHT</h5>
              <p className="text-muted mb-4">
                Gửi yêu cầu hỗ trợ và trao đổi nhanh chóng với cố vấn học tập
              </p>
              <button
                className="btn btn-success w-100 btn-lg rounded-pill"
                onClick={handleNavigate}
              >
                <i className="fa-regular fa-comments me-2"></i> Kết nối & đặt lịch ngay
              </button>
              <small className="d-block text-muted mt-3">
                Bạn có thể đặt lịch gặp trực tiếp sau khi kết nối
              </small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
