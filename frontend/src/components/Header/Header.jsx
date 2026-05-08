import "./Header.css";
import learning from "../../assets/image/e-learning.jpg";

function Hero() {
  return (
    <header className="hero">
      <div className="container">
        <div className="row g-4 align-items-center">
          
          <div className="col-lg-6">
            <span className="badge badge-soft mb-3">
              <i className="fa-solid fa-shield-check me-2"></i>
              Nền tảng quản lý & kết nối CVHT cho sinh viên
            </span>

            <h1 className="display-5 mb-3">
              Kết nối cố vấn <span className="text-success">trực tuyến</span> —
              rõ ràng, nhanh chóng, hiệu quả
            </h1>

            <p
              className="lead text-secondary mx-auto"
              style={{ maxWidth: "700px" }}
            >
              Tìm cố vấn phù hợp, đặt lịch {""}
              <em>nhanh chóng</em> và học tập hiệu quả hơn.
            </p>
          </div>

          
          <div className="col-lg-6 d-none d-lg-block text-center">
            <img
              src={learning}
              alt="Background"
              className="img-fluid rounded-3 shadow-soft"
              style={{ maxHeight: "420px", objectFit: "contain" }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Hero;
