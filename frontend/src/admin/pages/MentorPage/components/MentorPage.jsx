import React, { useEffect, useState } from "react";
import axios from "axios";
import "./MentorPage.css";
import ViewMentorModal from "../../../components/ViewModal/ViewModal";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

function MentorPage() {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [formData, setFormData] = useState({
    fullname: "",
    username: "",
    email: "",
    phone: "",
    avatar: "",
    specialization: "",
    degree: "",
    experienceYears: "",
    position: "",
    department: "",
  });
  const [editMentor, setEditMentor] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [showViewModal, setShowViewModal] = useState(false);
  const [mentorDetail, setMentorDetail] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [mentorSchedules, setMentorSchedules] = useState({});
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedMentorSchedule, setSelectedMentorSchedule] = useState([]);
  const [selectedMentorName, setSelectedMentorName] = useState("");

  const handleShowSchedule = (mentorId) => {
    const mentor = mentors.find((m) => m.id === mentorId);
    setSelectedMentorSchedule(mentorSchedules[mentorId] || []);
    setSelectedMentorName(mentor?.user?.fullname || "Không xác định");
    setShowScheduleModal(true);
  };

  useEffect(() => {
    fetchMentors();
  }, []);

  useEffect(() => {
    if (successMessage || errorMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
        setErrorMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, errorMessage]);

  const fetchMentors = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/mentor", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMentors(res.data.data);
      res.data.data.forEach((m) => fetchSchedulesForMentor(m.id));
    } catch (error) {
      console.error("Error fetching mentors:", error);
      setErrorMessage(
        "Không tải được danh sách cố vấn học tập. Vui lòng thử lại!"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleViewClick = (mentor) => {
    setMentorDetail(mentor);
    setShowViewModal(true);
  };
  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setMentorDetail(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value };

    let errorMsg = "";
    if (name === "phone") {
      const phoneRegex = /^0\d{9}$/;
      if (!phoneRegex.test(value)) {
        errorMsg =
          "Số điện thoại phải đúng 10 số, bắt đầu bằng 0 và chỉ chứa chữ số!";
      }
    }
    if (name === "experienceYears") {
      if (!/^[1-9]\d*$/.test(value)) {
        errorMsg = "Năm kinh nghiệm phải là số nguyên dương lớn hơn 0!";
      }
    }
    if (name === "specialization" || name === "department") {
      if (/\d/.test(value)) {
        errorMsg = `${
          name === "specialization" ? "Chuyên môn" : "Khoa"
        } không được chứa chữ số!`;
      }
    }
    setFormData(newFormData);
    setErrorMessage(errorMsg);
  };

  const resetForm = () => {
    setFormData({
      fullname: "",
      username: "",
      email: "",
      phone: "",
      avatar: "",
      specialization: "",
      degree: "",
      experienceYears: "",
      position: "",
      department: "",
    });

    setEditMentor(null);

    setErrorMessage("");
  };

  const openFormModal = (mentor = null) => {
    if (mentor) {
      setEditMentor(mentor);
      setFormData({
        fullname: mentor.user?.fullname || "",
        username: mentor.user?.username || "",
        email: mentor.user?.email || "",
        phone: mentor.user?.phone || "",
        specialization: mentor.specialization || "",
        degree: mentor.degree || "",
        experienceYears: mentor.experienceYears || "",
        position: mentor.position || "",
        department: mentor.department || "",
      });
    } else {
      resetForm();
    }
    setShowFormModal(true);
  };

  const closeFormModal = () => {
    resetForm();
    setShowFormModal(false);
  };

  const handleAddMentor = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    const token = localStorage.getItem("token");

    if (!token) {
      setErrorMessage("Bạn cần đăng nhập!");
      setSubmitting(false);
      return;
    }

    if (
      !formData.fullname ||
      !formData.username ||
      !formData.email ||
      !formData.phone ||
      !formData.specialization ||
      !formData.experienceYears ||
      !formData.department ||
      !formData.position ||
      !formData.degree
    ) {
      setErrorMessage("Vui lòng điền đầy đủ tất cả các trường bắt buộc.");
      setSubmitting(false);
      return;
    }
    if (!/^0\d{9}$/.test(formData.phone)) {
      setErrorMessage(
        "Số điện thoại phải đúng 10 số, bắt đầu bằng 0 và chỉ chứa chữ số!"
      );
      setSubmitting(false);
      return;
    }

    if (!/^[1-9]\d*$/.test(formData.experienceYears)) {
      setErrorMessage("Năm kinh nghiệm phải là số nguyên dương lớn hơn 0!");
      setSubmitting(false);
      return;
    }
    if (/\d/.test(formData.specialization)) {
      setErrorMessage("Chuyên môn không được chứa chữ số!");
      setSubmitting(false);
      return;
    }
    if (/\d/.test(formData.department)) {
      setErrorMessage("Khoa không được chứa chữ số!");
      setSubmitting(false);
      return;
    }
    const formDataToSend = new FormData();
    formDataToSend.append("fullname", formData.fullname);
    formDataToSend.append("username", formData.username);
    formDataToSend.append("email", formData.email);
    formDataToSend.append("phone", formData.phone);

    formDataToSend.append("specialization", formData.specialization);
    formDataToSend.append("experienceYears", formData.experienceYears);
    formDataToSend.append("department", formData.department);
    formDataToSend.append("position", formData.position);
    formDataToSend.append("degree", formData.degree);

    try {
      await axios.post("http://localhost:8080/api/mentor", formDataToSend, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Thêm cố vấn học tập thành công!");
      closeFormModal();
      fetchMentors();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi thêm cố vấn học tập: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateMentor = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      setErrorMessage("Bạn cần đăng nhập!");
      return;
    }
    if (!/^0\d{9}$/.test(formData.phone)) {
      setErrorMessage(
        "Số điện thoại phải đúng 10 số, bắt đầu bằng 0 và chỉ chứa chữ số!"
      );
      setSubmitting(false);
      return;
    }

    if (!/^[1-9]\d*$/.test(formData.experienceYears)) {
      setErrorMessage("Năm kinh nghiệm phải là số nguyên dương lớn hơn 0!");
      setSubmitting(false);
      return;
    }
    if (/\d/.test(formData.specialization)) {
      setErrorMessage("Chuyên môn không được chứa chữ số!");
      return;
    }
    if (/\d/.test(formData.department)) {
      setErrorMessage("Khoa không được chứa chữ số!");
      return;
    }
    const formDataToSend = new FormData();

    formDataToSend.append("fullname", formData.fullname);
    formDataToSend.append("username", formData.username);
    formDataToSend.append("email", formData.email);
    formDataToSend.append("phone", formData.phone);

    formDataToSend.append("specialization ", formData.specialization);
    formDataToSend.append("experienceYears", formData.experienceYears);
    formDataToSend.append("department", formData.department);
    formDataToSend.append("position", formData.position);
    formDataToSend.append("degree", formData.degree);

    try {
      await axios.put(
        `http://localhost:8080/api/mentor/${editMentor.id}`,
        formDataToSend,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Cập nhật cố vấn học tập thành công!");
      closeFormModal();
      fetchMentors();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi cập nhật cố vấn học tập: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };

  const handleDeleteMentor = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa cố vấn học tập này?")) return;
    try {
      const token = localStorage.getItem("token");

      await axios.delete(`http://localhost:8080/api/mentor/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa cố vấn học tập thành công!");
      fetchMentors();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi xóa cố vấn học tập: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const handleRestoreMentor = async (id) => {
    if (!window.confirm("Bạn có chắc muốn khôi phục mentor này?")) return;
    try {
      const token = localStorage.getItem("token");

      await axios.patch(
        `http://localhost:8080/api/mentor/${id}/restore`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSuccessMessage("Khôi phục cố vấn học tập thành công!");
      fetchMentors();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi khôi phục cố vấn học tập: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const fetchSchedulesForMentor = async (mentorId) => {
    try {
      const res = await axios.get(
        `http://localhost:8080/api/schedule/${mentorId}`
      );
      const available = res.data.data.filter((s) => s.status === "available");

      setMentorSchedules((prev) => ({
        ...prev,
        [mentorId]: available,
      }));
    } catch (error) {
      console.error(`Lỗi tải lịch mentor ${mentorId}:`, error);
    }
  };

  const filteredMentors = mentors.filter((mentor) => {
    const keyword = searchTerm.toLowerCase();
    return (
      mentor.user?.fullname?.toLowerCase().includes(keyword) ||
      mentor.user?.username?.toLowerCase().includes(keyword) ||
      mentor.user?.email?.toLowerCase().includes(keyword) ||
      mentor.specialization.toLowerCase().includes(keyword) ||
      mentor.degree.toLowerCase().includes(keyword)
    );
  });

  const indexOfLastMentor = currentPage * itemsPerPage;
  const indexOfFirstMentor = indexOfLastMentor - itemsPerPage;
  const currentMentors = filteredMentors.slice(
    indexOfFirstMentor,
    indexOfLastMentor
  );

  const totalPages = Math.ceil(filteredMentors.length / itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleExportExcel = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setErrorMessage("Bạn cần đăng nhập!");
        return;
      }

      const res = await axios.get("http://localhost:8080/api/mentor/export", {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "mentors.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Lỗi khi xuất Excel:", error);
      setErrorMessage("Xuất file thất bại! Vui lòng thử lại");
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container my-4">
      {successMessage && (
        <div
          className="alert alert-success alert-dismissible fade show"
          role="alert"
        >
          {successMessage}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccessMessage("")}
            aria-label="Close"
          ></button>
        </div>
      )}
      {errorMessage && (
        <div
          className="alert alert-danger alert-dismissible fade show"
          role="alert"
        >
          {errorMessage}
          <button
            type="button"
            className="btn-close"
            onClick={() => setErrorMessage("")}
            aria-label="Close"
          ></button>
        </div>
      )}
      <div className="d-flex justify-content-between align-items-center">
        <h4 className="text-success fw-bold">DANH SÁCH CỐ VẤN HỌC TẬP</h4>
        <div className="filter-controls mb-3">
          <input
            type="text"
            className="form-control"
            placeholder="Tìm kiếm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: "300px" }}
          />

          <button className="btn btn-success" onClick={handleExportExcel}>
            <i className="bi bi-file-earmark-excel-fill me-1"></i> Xuất danh
            sách
          </button>

          <button className="btn btn-success" onClick={() => openFormModal()}>
            <i className="bi bi-plus-lg me-1"></i> Thêm cố vấn học tập
          </button>
        </div>
      </div>

      <Modal show={showFormModal} onHide={closeFormModal} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {editMentor ? "Cập nhật cố vấn" : "Thêm cố vấn"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {errorMessage && (
            <div
              className="alert alert-danger alert-dismissible fade show"
              role="alert"
            >
              {errorMessage}
              <button
                type="button"
                className="btn-close"
                onClick={() => setErrorMessage("")}
                aria-label="Close"
              ></button>
            </div>
          )}
          <form onSubmit={editMentor ? handleUpdateMentor : handleAddMentor}>
            <div className="text-center mb-3">
              <img
                src="https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                alt="default-avatar"
                className="rounded-circle border border-3 border-white shadow-sm"
                style={{ width: "120px", height: "120px", objectFit: "cover" }}
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Họ và tên</label>
              <input
                type="text"
                className="form-control"
                placeholder="Nhập họ và tên..."
                name="fullname"
                value={formData.fullname}
                onChange={handleChange}
                required
              />
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Username</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập username..."
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="Nhập email..."
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Số điện thoại</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập số điện thoại..."
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Chuyên môn</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập chuyên môn..."
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-12">
                <label className="form-label fw-semibold">
                  Năm kinh nghiệm
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập năm kinh nghiệm..."
                  name="experienceYears"
                  value={formData.experienceYears}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Chức vụ</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập chức vụ..."
                  name="position"
                  value={formData.position}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Khoa</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập khoa..."
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="col-md-12">
              <label className="form-label fw-semibold">Học vị</label>
              <select
                className="form-control"
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                required
              >
                <option value="">-- Chọn học vị --</option>
                <option value="Cử nhân">Cử nhân</option>
                <option value="Thạc sĩ">Thạc sĩ</option>
                <option value="Tiến sĩ">Tiến sĩ</option>
                <option value="Phó Giáo sư">Phó Giáo sư</option>
                <option value="Giáo sư">Giáo sư</option>
              </select>
            </div>

            <div className="d-flex justify-content-end mt-3">
              <button
                type="button"
                className="btn btn-outline-secondary me-2"
                onClick={closeFormModal}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn btn-success"
                disabled={submitting}
              >
                {submitting ? "Đang lưu..." : editMentor ? "Cập nhật" : "Lưu"}
              </button>
            </div>
          </form>
        </Modal.Body>
      </Modal>
      <Modal
        show={showScheduleModal}
        onHide={() => setShowScheduleModal(false)}
        centered
        size="md"
      >
        <Modal.Header closeButton>
          <Modal.Title>Lịch trống của {selectedMentorName}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedMentorSchedule.length > 0 ? (
            <table className="table table-bordered table-sm align-middle text-center">
              <thead className="table-success">
                <tr>
                  <th>Ngày</th>
                  <th>Giờ bắt đầu</th>
                  <th>Giờ kết thúc</th>
                </tr>
              </thead>
              <tbody>
                {selectedMentorSchedule.map((s, i) => (
                  <tr key={i}>
                    <td>{new Date(s.date).toLocaleDateString("vi-VN")}</td>
                    <td>{s.start_time?.slice(11, 16)}</td>
                    <td>{s.end_time?.slice(11, 16)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-muted text-center mb-0">Không có lịch trống.</p>
          )}
        </Modal.Body>
      </Modal>

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-success">
            <tr className="text-center">
              <th style={{ width: "15%" }}>ID</th>
              <th style={{ width: "25%" }}>Thông tin cá nhân</th>

              <th style={{ width: "25%" }}>Chuyên môn</th>
              <th style={{ width: "20%" }}>Lịch trống</th>
              <th style={{ width: "15%" }}></th>
            </tr>
          </thead>
          <tbody>
            {currentMentors.length > 0 ? (
              currentMentors.map((mentor) => (
                <tr key={mentor.id} className="align-middle">
                  <td className="text-center">{mentor.id}</td>
                  <td>
                    <div className="d-flex align-items-center">
                      <img
                        src={
                          mentor.user?.avatar ||
                          "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                        }
                        alt="avatar"
                        className="rounded-circle border me-3"
                        style={{
                          width: "48px",
                          height: "48px",
                          objectFit: "cover",
                        }}
                      />
                      <div>
                        <h6 className="mb-0 fw-semibold">
                          {mentor.user?.fullname || "Chưa có tên"}
                        </h6>
                        <small className="text-muted d-block">
                          Username: {mentor.user?.username || "-"}
                        </small>
                        <small className="text-muted d-block">
                          Gmail: {mentor.user?.email || "-"}
                        </small>
                        <small className="text-muted">
                          SĐT: {mentor.user?.phone || "-"}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td className="text-center">{mentor.specialization}</td>
                  <td className="text-center">
                    {mentorSchedules[mentor.id] ? (
                      mentorSchedules[mentor.id].length > 0 ? (
                        <>
                          <span className="badge bg-success">
                            {mentorSchedules[mentor.id].length} lịch trống
                          </span>
                          <button
                            className="btn btn-sm btn-outline-info ms-2"
                            onClick={() => handleShowSchedule(mentor.id)}
                          >
                            <i className="bi bi-calendar-week"></i>
                          </button>
                        </>
                      ) : (
                        <span className="text-muted">Không có lịch trống</span>
                      )
                    ) : (
                      <div
                        className="spinner-border spinner-border-sm text-success"
                        role="status"
                      ></div>
                    )}
                  </td>

                  <td>
                    <button
                      className="btn btn-sm btn-outline-primary me-2"
                      onClick={() => handleViewClick(mentor)}
                      title="Xem chi tiết cố vấn"
                    >
                      <i className="bi bi-eye"></i>
                    </button>

                    {mentor.isDeleted ? (
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => handleRestoreMentor(mentor.id)}
                        title="Khôi phục cố vấn"
                      >
                        <i className="bi bi-arrow-counterclockwise"></i>
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn btn-sm btn-outline-success me-2"
                          onClick={() => openFormModal(mentor)}
                          title="Sửa cố vấn"
                        >
                          <i className="bi bi-pencil"></i>
                        </button>

                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDeleteMentor(mentor.id)}
                          title="Xóa cố vấn"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" className="text-center text-muted py-3">
                  Không có cố vấn nào
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="pagination-container">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </div>
      {showViewModal && mentorDetail && (
        <ViewMentorModal
          mentorDetail={mentorDetail}
          onClose={handleCloseViewModal}
        />
      )}
    </div>
  );
}

export default MentorPage;
