import React, { useState, useEffect } from "react";
import axios from "axios";
import Hero from "../../../components/Hero/Hero";
import mentorHero from "../../../assets/image/mentor-hero.png";

export default function Settings() {
  const [qrCode, setQrCode] = useState(null);
  const [otp, setOtp] = useState("");
  const [isEnabled, setIsEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [secret, setSecret] = useState("");

  const token = localStorage.getItem("token");
  console.log("Token từ localStorage:", token);

  const axiosInstance = axios.create({
    baseURL: "http://localhost:8080/api/auth",
    headers: { Authorization: `Bearer ${token}` },
  });

  useEffect(() => {
    if (!token) {
      setMessage("Bạn chưa login hoặc token không hợp lệ.");
      return;
    }

    const fetch2FAStatus = async () => {
      try {
        const res = await axiosInstance.get("/2fa/status");
        console.log("2FA status:", res.data);
        setIsEnabled(res.data.is2FAEnabled);
      } catch (err) {
        console.error(
          "Lỗi khi kiểm tra trạng thái xác thực:",
          err.response?.data
        );
        setMessage(
          err.response?.data?.message || "Lỗi khi lấy trạng thái xác thực"
        );
      }
    };

    fetch2FAStatus();
  }, [token]);

  const handleEnable2FA = async () => {
    try {
      const res = await axiosInstance.post("/2fa/enable");
      console.log(" Secret từ enable2FA:", res.data.secret);
      setQrCode(res.data.qrCode);
      setSecret(res.data.secret);
      setMessage("Quét QR bằng Authenticator và nhập OTP bên dưới.");
    } catch (err) {
      console.error(err.response?.data);
      setMessage(err.response?.data?.message || "Lỗi khi bật xác thực");
    }
  };

  const handleVerify2FA = async () => {
    try {
      console.log(" Gửi verify với:", { otp, secret });
      await axiosInstance.post("/2fa/verify", { token: otp, secret });
      setIsEnabled(true);
      setMessage("Xác thực đã được bật thành công!");
    } catch (err) {
      console.error(err.response?.data);
      setMessage(err.response?.data?.message || "OTP không hợp lệ.");
    }
  };

  return (
    <>
      <Hero
        title="Bảo mật tài khoản với xác thực 2 lớp"
        subtitle="Kích hoạt xác thực 2 lớp để bảo vệ tài khoản của bạn"
        background={mentorHero}
      />
      <div className="container py-4 min-vh-100">
        {!isEnabled ? (
          <div className="card p-3">
            <h5>Bật xác thực 2 lớp </h5>
            {!qrCode ? (
              <button className="btn btn-success" onClick={handleEnable2FA}>
                Bật xác thực
              </button>
            ) : (
              <>
                <div className="text-center mb-3">
                  <img src={qrCode} alt="QR Code" />
                </div>
                <input
                  type="text"
                  className="form-control mb-2"
                  placeholder="Nhập mã OTP từ Authenticator"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
                <button className="btn btn-success" onClick={handleVerify2FA}>
                  Xác minh OTP
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="alert alert-success">
            Xác thực 2 lớp đã được bật cho tài khoản của bạn
          </div>
        )}

        {message && <div className="mt-3 alert alert-success">{message}</div>}
      </div>
    </>
  );
}
