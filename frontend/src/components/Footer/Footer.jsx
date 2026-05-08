import "./Footer.css";
import { UserContext } from "../../utils/Context";
import { useContext } from "react";

function Footer() {
  const { currentUser } = useContext(UserContext);
  const role = currentUser?.role || "student";
  return (
    <footer className="footer bg-dark text-light pt-5 pb-3 mt-auto">
      <div className="container">
        <div className="row gy-4">
          <div className="col-md-4">
            <a
              className="navbar-brand fw-bold text-white mb-3 d-block"
              href="#"
            >
              <i className="fa-solid fa-graduation-cap me-2 text-success"></i>
              Advisr
            </a>
            <p className="small">
              Hệ thống quản lý cố vấn học tập trực tuyến – giúp sinh viên và
              giảng viên kết nối, trao đổi, và theo dõi tiến độ học tập hiệu
              quả.
            </p>
          </div>

          <div className="col-md-4 text-center">
            <h6 className="fw-bold text-white mb-3">Liên kết nhanh</h6>
            <ul className="list-unstyled d-flex justify-content-between flex-nowrap small mb-0">
              {role === "student" ? (
                <>
                  <li>
                    <a href="/" className="footer-link">
                      Trang chủ
                    </a>
                  </li>
                  <li>
                    <a href="/advisor" className="footer-link">
                      Cố vấn
                    </a>
                  </li>
                  <li>
                    <a href="/documents" className="footer-link">
                      Tài liệu
                    </a>
                  </li>
                  <li>
                    <a href="/faq" className="footer-link">
                      FAQ
                    </a>
                  </li>
                  <li>
                    <a href="/forum" className="footer-link">
                      Diễn đàn
                    </a>
                  </li>
                </>
              ) : role === "mentor" ? (
                <>
                  <li>
                    <a href="/dashboard" className="footer-link">
                      Tổng quan
                    </a>
                  </li>
                  <li>
                    <a href="/manage-students" className="footer-link">
                      Quản lý sinh viên
                    </a>
                  </li>
                  <li>
                    <a href="/manage-documents" className="footer-link">
                      Quản lý tài liệu
                    </a>
                  </li>
                  <li>
                    <a href="/forum" className="footer-link">
                      Diễn đàn
                    </a>
                  </li>
                  <li>
                    <a href="/booking-history" className="footer-link">
                      Lịch cố vấn
                    </a>
                  </li>
                </>
              ) : null}
            </ul>
          </div>

          <div className="col-md-4">
            <h6 className="fw-bold text-white mb-3">Liên hệ</h6>
            <ul className="list-unstyled small">
              <li className="mb-2">
                <i className="bi bi-envelope-fill text-success me-2"></i>
                support@advisr.edu.vn
              </li>
              <li className="mb-2">
                <i className="bi bi-telephone-fill text-success me-2"></i>
                0123 456 789
              </li>
            </ul>
          </div>
        </div>

        <hr className="my-4 border-secondary" />
        <div className="text-center small text-secondary">
          © 2025 Advisr - Quản lý và kết nối cố vấn học tập cho sinh viên
        </div>
      </div>
    </footer>
  );
}

export default Footer;
