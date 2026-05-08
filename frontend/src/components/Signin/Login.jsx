import React, { useState, useContext } from "react";
import axios from "axios";
import { UserContext } from "../../utils/Context";
import { useNavigate } from "react-router-dom";
import "./login.css";
export default function SignIn() {
  const { setCurrentUser } = useContext(UserContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [role, setRole] = useState("student");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [require2FA, setRequire2FA] = useState(false);
  const [userId, setUserId] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      if (!require2FA) {
        console.log("[Step1] Gửi login:", { email, password });

        const response = await axios.post(
          "http://localhost:8080/api/auth/login",
          { email, password, role }
        );

        console.log("[Step1] Response từ BE:", response.data);

        if (response.data.require2FA) {
          console.log("User bật 2FA → cần OTP");
          setRequire2FA(true);
          setUserId(response.data.userId);
        } else {
          const { user, token } = response.data;
          console.log("[Step1] Login thành công, token:", token, "user:", user);
          saveUserAndRedirect(user, token);
        }
      } else {
        console.log("[Step2] Gửi OTP verify:", { userId, otp });

        const response = await axios.post(
          "http://localhost:8080/api/auth/login/2fa",
          { userId, token2FA: otp }
        );

        console.log("[Step2] Response từ BE:", response.data);

        const { user, token } = response.data;
        console.log("[Step2] Login + OTP thành công:", { user, token });
        saveUserAndRedirect(user, token);
      }
    } catch (err) {
      console.error("Lỗi khi login:", err.response?.data || err.message);
      setErrorMessage(err.response?.data?.message || "Đăng nhập thất bại.");
    } finally {
      setIsLoading(false);
    }
  };

  const saveUserAndRedirect = (user, token) => {
    console.log("Save user vào localStorage:", { ...user, token });

    setCurrentUser({ ...user, token });
    localStorage.setItem("user", JSON.stringify({ ...user, token }));
    localStorage.setItem("token", token);
    localStorage.setItem("userId", user.id.toString());
    localStorage.setItem("role", user.role);
    localStorage.setItem("avatar", user.avatar || "");

    localStorage.setItem("mentorId", user.mentor?.id || "");

    setRequire2FA(false);

    if (user.role === "admin") navigate("/admin");
    else if (user.role === "mentor") navigate("/mentor-homepage");
    else navigate("/");
  };

  return (
    <div className="auth-container d-flex align-items-center justify-content-center">
      <div className="card shadow-lg auth-card">
        <div className="card-body">
          <h3 className="text-center mb-2 text-success">
            {require2FA ? "Xác thực OTP" : "Đăng nhập"}
          </h3>
          <p className="text-center text-muted mb-4">
            {require2FA
              ? "Nhập mã OTP từ ứng dụng Authenticator để hoàn tất đăng nhập"
              : role === "student"
              ? "Truy cập tài khoản sinh viên để kết nối cố vấn"
              : role === "mentor"
              ? "Truy cập tài khoản cố vấn để hỗ trợ sinh viên"
              : "Đăng nhập với quyền quản trị hệ thống"}
          </p>

          {!require2FA && (
            <div className="d-flex justify-content-center mb-3 role-group">
              <button
                type="button"
                className={`btn role-btn ${
                  role === "student" ? "btn-success" : "btn-outline-success"
                }`}
                onClick={() => setRole("student")}
              >
                Sinh viên
              </button>
              <button
                type="button"
                className={`btn role-btn ${
                  role === "mentor" ? "btn-success" : "btn-outline-success"
                }`}
                onClick={() => setRole("mentor")}
              >
                Cố vấn học tập
              </button>
              <button
                type="button"
                className={`btn role-btn ${
                  role === "admin" ? "btn-success" : "btn-outline-success"
                }`}
                onClick={() => setRole("admin")}
              >
                Admin
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="alert alert-danger" role="alert">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {!require2FA ? (
              <>
                <div className="row mb-3">
                  <div className="col-md-12 position-relative">
                    <i className="bi bi-person-circle auth-input-icon"></i>
                    <input
                      type="text"
                      className="form-control form-control-lg rounded-3"
                      placeholder="Email của bạn"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="row mb-3">
                  <div className="col-md-12 position-relative">
                    <i className="bi bi-lock-fill auth-input-icon"></i>
                    <input
                      type="password"
                      className="form-control form-control-lg rounded-3"
                      placeholder="Mật khẩu"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="row mb-3">
                <div className="col-md-12 position-relative">
                  <i className="bi bi-shield-lock-fill auth-input-icon"></i>
                  <input
                    type="text"
                    className="form-control form-control-lg rounded-3"
                    placeholder="Nhập mã OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-gradient w-100 py-2 fw-semibold rounded-3 text-white"
              disabled={isLoading}
            >
              {isLoading
                ? "Đang xử lý..."
                : require2FA
                ? "Xác thực OTP"
                : "Đăng nhập"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
