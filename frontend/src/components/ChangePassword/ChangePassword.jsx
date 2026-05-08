import React, { useState, useContext } from "react";
import axios from "axios";
import { UserContext } from "../../utils/Context";
import { Modal, Button } from "react-bootstrap";

function ChangePasswordForm({ userId }) {
  const { currentUser, setCurrentUser } = useContext(UserContext);

  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showModal, setShowModal] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const { oldPassword, newPassword, confirmPassword } = passwordData;

    if (!oldPassword || !newPassword || !confirmPassword) {
      setErrorMessage("Vui lòng điền đầy đủ thông tin");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage("Mật khẩu mới phải có ít nhất 6 ký tự");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp");
      return;
    }

    try {
      const dataToSend = {
        fullName: currentUser.fullName,
        oldPassword: oldPassword,
        password: newPassword,
      };

      const response = await axios.put(
        `http://localhost:8080/api/user/${userId}`,
        dataToSend,
        {
          headers: {
            Authorization: `Bearer ${currentUser.token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.success) {
        setSuccessMessage("Đổi mật khẩu thành công!");
        setPasswordData({
          oldPassword: "",
          newPassword: "",
          confirmPassword: "",
        });

        setShowModal(true);
      } else {
        setErrorMessage(response.data.message || "Đổi mật khẩu thất bại");
      }
    } catch (error) {
      setErrorMessage(
        "Đổi mật khẩu thất bại: " +
          (error.response?.data?.message || error.message)
      );
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setCurrentUser(null);
    window.location.href = "/signin";
  };

  return (
    <div className="container">
      <form onSubmit={handlePasswordChange}>
        {errorMessage && (
          <div
            className="alert alert-danger alert-dismissible fade show"
            role="alert"
          >
            {errorMessage}
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={() => setErrorMessage("")}
            ></button>
          </div>
        )}

        {successMessage && (
          <div
            className="alert alert-success alert-dismissible fade show"
            role="alert"
          >
            {successMessage}
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={() => setSuccessMessage("")}
            ></button>
          </div>
        )}

        <div className="mb-3">
          <label className="form-label fw-semibold">Mật khẩu hiện tại</label>
          <input
            type="password"
            className="form-control"
            value={passwordData.oldPassword}
            onChange={(e) =>
              setPasswordData({
                ...passwordData,
                oldPassword: e.target.value,
              })
            }
          />
        </div>

        <div className="mb-3">
          <label className="form-label fw-semibold">Mật khẩu mới</label>
          <input
            type="password"
            className="form-control"
            value={passwordData.newPassword}
            onChange={(e) =>
              setPasswordData({
                ...passwordData,
                newPassword: e.target.value,
              })
            }
          />
        </div>

        <div className="mb-3">
          <label className="form-label fw-semibold">
            Xác nhận mật khẩu mới
          </label>
          <input
            type="password"
            className="form-control"
            value={passwordData.confirmPassword}
            onChange={(e) =>
              setPasswordData({
                ...passwordData,
                confirmPassword: e.target.value,
              })
            }
          />
        </div>

        <div className="text-center mt-4">
          <button
            type="submit"
            className="btn btn-success px-4 py-2 rounded-3 fw-semibold"
          >
            <i className="bi bi-lock me-2"></i> Đổi mật khẩu
          </button>
        </div>
      </form>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton></Modal.Header>
        <Modal.Body>
          <p>
            Bạn muốn tiếp tục đăng nhập hay đăng xuất để đăng nhập lại với mật
            khẩu mới?
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Tiếp tục đăng nhập
          </Button>
          <Button variant="danger" onClick={handleLogout}>
            Đăng xuất
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default ChangePasswordForm;
