import "./Footer.css";
function Footer() {
  return (
    <footer>
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <a
              className="navbar-brand fw-bold text-white mb-3 d-block"
              href="#"
            >
              <i className="fa-solid fa-graduation-cap me-2 text-primary"></i>
              Advisr
            </a>
            <p className="small">
              Hệ thống cố vấn học thuật trực tuyến của Nhà trường, giúp sinh
              viên tiếp cận cố vấn nhanh chóng và hiệu quả.
            </p>
            <div className="d-flex gap-3 social-icons mt-3">
              <a href="#">
                <i className="fab fa-facebook-f"></i>
              </a>
              <a href="#">
                <i className="fab fa-twitter"></i>
              </a>
              <a href="#">
                <i className="fab fa-instagram"></i>
              </a>
              <a href="#">
                <i className="fab fa-linkedin-in"></i>
              </a>
            </div>
          </div>

          <div className="col-lg-2 col-md-4">
            <h6 className="fw-bold text-white mb-3">Về chúng tôi</h6>
            <ul className="list-unstyled small">
              <li className="mb-2">
                <a href="#">Giới thiệu</a>
              </li>
              <li className="mb-2">
                <a href="#">Đội ngũ</a>
              </li>
              <li className="mb-2">
                <a href="#">Tuyển dụng</a>
              </li>
              <li className="mb-2">
                <a href="#">Liên hệ</a>
              </li>
            </ul>
          </div>

          <div className="col-lg-2 col-md-4">
            <h6 className="fw-bold text-white mb-3">Hỗ trợ</h6>
            <ul className="list-unstyled small">
              <li className="mb-2">
                <a href="#faq">FAQ</a>
              </li>
              <li className="mb-2">
                <a href="#">Chính sách bảo mật</a>
              </li>
              <li className="mb-2">
                <a href="#">Điều khoản sử dụng</a>
              </li>
            </ul>
          </div>

          <div className="col-lg-4 col-md-4">
            <h6 className="fw-bold text-white mb-3">Đăng ký nhận tin</h6>
            <p className="small">
              Nhận các cập nhật mới nhất về các chương trình cố vấn và tài liệu
              hữu ích.
            </p>
            <form>
              <div className="input-group mb-3">
                <input
                  type="email"
                  className="form-control"
                  placeholder="Email của bạn"
                  aria-label="Email của bạn"
                />
                <button className="btn btn-primary" type="submit">
                  Đăng ký
                </button>
              </div>
            </form>
          </div>
        </div>

        <hr className="my-4 border-secondary" />
        <div className="text-center small">
          © 2025 Advisr. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default Footer;
