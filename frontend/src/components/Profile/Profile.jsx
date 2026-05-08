import { useState, useEffect, useContext } from "react";
import "bootstrap-icons/font/bootstrap-icons.css";
import axios from "axios";
import { UserContext } from "../../utils/Context";
import ChangePasswordForm from "../ChangePassword/ChangePassword";

function ProfilePage({ user }) {
  const { currentUser, setCurrentUser } = useContext(UserContext);

  const [formData, setFormData] = useState({
    fullname: "",
    username: "",
    email: "",
    phone: "",
    id: "",
    password: "",
    major: "",
    position: "",
    specialization: "",
    description: "",
    goal: "",
    topic: "",
    department: "",
    experienceYears: "",
  });

  const [avatar, setAvatar] = useState(
    user?.avatar ||
      "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
  );
  const [preview, setPreview] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [activeTab, setActiveTab] = useState("profile");
  //const [errors, setErrors] = useState({});

  useEffect(() => {
    //   setErrors({});
  }, [user]);

  useEffect(() => {
    if (user) {
      setFormData({
        fullname: user.fullname || "",
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        password: "",
        major: user.student?.major || "",
        id: user.student?.id || "",

        position: user.mentor?.position || "",
        specialization: user.mentor?.specialization || "",
        goal: user.student?.goal || user.mentor?.goal || "",
        topic: user.student?.topic || user.mentor?.topic || "",

        experienceYears: user.mentor?.experienceYears || "",
        department: user.mentor?.department || "",
        description: user.mentor?.description || "",
      });

      setAvatar(
        user.avatar ||
          "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
      );
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      setAvatar(file);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    setErrorMessage("");

    try {
      const formDataToSend = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (k !== "id") formDataToSend.append(k, v);
      });

      if (avatar instanceof File) {
        formDataToSend.append("avatar", avatar);
      }

      const response = await axios.put(
        `http://localhost:8080/api/user/${user.id}`,
        formDataToSend,
        {
          headers: {
            Authorization: `Bearer ${currentUser.token}`,
          },
        }
      );

      const updated = response.data.data;
      const newUser = { ...currentUser, ...updated };
      setCurrentUser(newUser);
      localStorage.setItem("user", JSON.stringify(newUser));

      setSuccessMessage("Hồ sơ đã được cập nhật!");
    } catch (error) {
      setErrorMessage(
        "Cập nhật hồ sơ thất bại: " +
          (error.response?.data?.message || error.message)
      );
      console.log(error);
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="card shadow border-0 rounded-4">
            <ul className="nav nav-tabs mb-3">
              <li className="nav-item">
                <button
                  className={`nav-link ${
                    activeTab === "profile" ? "active  fw-bold" : ""
                  }`}
                  style={{
                    color: activeTab === "profile" ? "#198754" : "inherit",
                  }}
                  onClick={() => setActiveTab("profile")}
                >
                  <i className="bi bi-person-circle me-1"></i> Hồ sơ
                </button>
              </li>

              <li className="nav-item">
                <button
                  className={`nav-link ${
                    activeTab === "password" ? "active fw-bold" : ""
                  }`}
                  style={{
                    color: activeTab === "password" ? "#198754" : "inherit",
                  }}
                  onClick={() => setActiveTab("password")}
                >
                  <i className="bi bi-lock-fill me-1"></i> Đổi mật khẩu
                </button>
              </li>
            </ul>

            {activeTab === "profile" && (
              <div className="card-body text-center bg-light rounded-top-4 p-4 position-relative">
                <div className="position-relative d-inline-block">
                  <img
                    src={preview || avatar}
                    alt="avatar"
                    className="rounded-circle border border-3 border-white shadow-sm"
                    style={{
                      width: "120px",
                      height: "120px",
                      objectFit: "cover",
                    }}
                  />
                  <label
                    htmlFor="avatarUpload"
                    className="btn btn-sm btn-outline-secondary rounded-circle position-absolute bottom-0 end-0"
                    style={{ transform: "translate(25%, -25%)" }}
                  >
                    <i className="bi bi-camera-fill"></i>
                  </label>
                  <input
                    type="file"
                    id="avatarUpload"
                    accept="image/*"
                    className="d-none"
                    onChange={handleAvatarChange}
                  />
                </div>
                <h3 className="fw-bold mt-3 mb-1">{formData.fullname}</h3>
                <span className="badge bg-success text-capitalize px-3 py-2">
                  {user.role}
                </span>
              </div>
            )}
            <div className="card-body px-4 py-4">
              {activeTab === "profile" ? (
                <form onSubmit={handleUpdate}>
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

                  {user.role === "mentor" && (
                    <>
                      <div className="row">
                        <div className="col-md-12 mb-3">
                          <label className="form-label fw-semibold">
                            Họ và tên
                          </label>
                          <input
                            type="text"
                            name="fullname"
                            className="form-control"
                            value={formData.fullname}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Username
                          </label>
                          <input
                            type="text"
                            name="username"
                            className="form-control"
                            required
                            value={formData.username}
                            readOnly
                          />
                        </div>

                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Email
                          </label>
                          <input
                            type="email"
                            name="email"
                            className="form-control"
                            required
                            value={formData.email}
                            readOnly
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Số điện thoại
                          </label>
                          <input
                            type="text"
                            name="phone"
                            className="form-control"
                            required
                            value={formData.phone}
                            onChange={handleChange}
                          />
                        </div>

                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Số năm kinh nghiệm
                          </label>
                          <input
                            type="text"
                            name="experienceYears"
                            className="form-control"
                            required
                            value={formData.experienceYears}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-12 mb-3">
                          <label className="form-label fw-semibold">Khoa</label>
                          <input
                            type="text"
                            name="department"
                            className="form-control"
                            required
                            value={formData.department}
                            readOnly
                          />
                        </div>

                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Chức danh/Vị trí
                          </label>
                          <input
                            type="text"
                            name="position"
                            className="form-control"
                            required
                            value={formData.position}
                            onChange={handleChange}
                          />
                        </div>

                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Chủ đề
                          </label>
                          <input
                            type="text"
                            name="topic"
                            className="form-control"
                            required
                            value={formData.topic}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Mục tiêu
                          </label>
                          <input
                            type="text"
                            name="goal"
                            className="form-control"
                            required
                            value={formData.goal}
                            onChange={handleChange}
                          />
                        </div>

                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Trình độ chuyên môn
                          </label>
                          <input
                            type="text"
                            name="specialization"
                            className="form-control"
                            required
                            value={formData.specialization}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="mb-3">
                        <label className="form-label fw-semibold">Mô tả</label>
                        <textarea
                          name="description"
                          className="form-control"
                          required
                          value={formData.description}
                          onChange={handleChange}
                        />
                      </div>
                    </>
                  )}

                  {user.role === "student" && (
                    <>
                      <div className="row">
                        <div className="col-md-12 mb-3">
                          <label className="form-label fw-semibold">
                            Mã số sinh viên
                          </label>
                          <input
                            type="text"
                            name="id"
                            className="form-control"
                            required
                            value={formData.id}
                            onChange={handleChange}
                            readOnly
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-12 mb-3">
                          <label className="form-label fw-semibold">
                            Họ và tên
                          </label>
                          <input
                            type="text"
                            name="fullname"
                            className="form-control"
                            required
                            value={formData.fullname}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Username
                          </label>
                          <input
                            type="text"
                            name="username"
                            className="form-control"
                            required
                            value={formData.username}
                            onChange={handleChange}
                            readOnly
                          />
                        </div>
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Email
                          </label>
                          <input
                            type="email"
                            name="email"
                            className="form-control"
                            required
                            value={formData.email}
                            onChange={handleChange}
                            readOnly
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-12 mb-3">
                          <label className="form-label fw-semibold">
                            Số điện thoại
                          </label>
                          <input
                            type="text"
                            name="phone"
                            className="form-control"
                            required
                            value={formData.phone}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-12 mb-3">
                          <label className="form-label fw-semibold">
                            Chuyên ngành
                          </label>
                          <input
                            type="text"
                            name="major"
                            className="form-control"
                            required
                            value={formData.major}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Chủ đề
                          </label>
                          <input
                            type="text"
                            name="topic"
                            className="form-control"
                            required
                            value={formData.topic}
                            onChange={handleChange}
                          />
                        </div>
                        <div className="col-md-6 mb-3">
                          <label className="form-label fw-semibold">
                            Mục tiêu
                          </label>
                          <input
                            type="text"
                            name="goal"
                            className="form-control"
                            required
                            value={formData.goal}
                            onChange={handleChange}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="text-center mt-4">
                    <button
                      type="submit"
                      className="btn btn-success px-4 py-2 rounded-3 fw-semibold"
                    >
                      <i className="bi bi-check-circle me-2"></i> Cập nhật hồ sơ
                    </button>
                  </div>
                </form>
              ) : (
                <ChangePasswordForm userId={user.id} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
