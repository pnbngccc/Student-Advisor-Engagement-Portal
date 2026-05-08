import React, { useEffect, useState } from "react";
import axios from "axios";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

function StudentPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    id: "",
    fullname: "",
    username: "",
    email: "",
    phone: "",
    major: "",
    avatar: "",
    gpa: "",
    credits_completed: "",
    credits_total: "155",
  });

  const [showForm, setShowForm] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [mentors, setMentors] = useState([]);
  const [editingMentorId, setEditingMentorId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    fetchStudents();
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

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/student", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStudents(res.data.data);
    } catch (error) {
      console.error("Error fetching students:", error);
      setErrorMessage("Không tải được danh sách sinh viên. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };
  const fetchMentors = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/mentor", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMentors(res.data.data);
    } catch (error) {
      console.error("Error fetching mentors:", error);
    }
  };
  useEffect(() => {
    fetchMentors();
  }, []);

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

    if (name === "gpa") {
      const num = parseFloat(value);
      if (isNaN(num)) {
        errorMsg = "GPA không hợp lệ!";
      } else if (num < 0) {
        errorMsg = "GPA không được là số âm";
      } else if (num > 4) {
        errorMsg = "GPA phải nhỏ hơn hoặc bằng 4.0";
      } else if (!/^\d+(\.\d{1,2})?$/.test(value)) {
        errorMsg = "GPA chỉ được có tối đa 2 chữ số sau dấu thập phân";
      }
    }

    if (name === "credits_completed") {
      const num = parseInt(value);
      const total = 155;
      if (isNaN(num)) {
        errorMsg = "Số tín chỉ hoàn thành phải là số nguyên";
      } else if (num < 0) {
        errorMsg = "Số tín chỉ hoàn thành không được âm";
      } else if (num > total) {
        errorMsg = `Số tín chỉ hoàn thành không được vượt quá ${total}`;
      }
    }
    if (name === "major") {
      const hasNumber = /\d/;
      if (hasNumber.test(value)) {
        errorMsg = "Chuyên ngành không được chứa chữ số!";
      }
    }
    setFormData(newFormData);
    setErrorMessage(errorMsg);
  };

  const handleImportChange = (e) => {
    setImportFile(e.target.files[0]);
  };

  const resetFormAndHide = () => {
    setFormData({
      id: "",
      fullname: "",
      username: "",
      email: "",
      phone: "",
      major: "",
      avatar: "",
      gpa: "",
      credits_completed: "",
      credits_total: "155",
    });

    setEditStudent(null);
    setShowForm(false);
    setErrorMessage("");
  };

  const handleToggleForm = () => {
    if (showForm) {
      resetFormAndHide();
    } else {
      setEditStudent(null);
      resetFormAndHide();
      setShowForm(true);
    }
  };

  const handleEditClick = (student) => {
    setEditStudent(student);
    setFormData({
      id: student.id || "",
      fullname: student.user?.fullname || "",
      username: student.user?.username || "",
      email: student.user?.email || "",
      phone: student.user?.phone || "",
      major: student.major || "",
      gpa: student.gpa || "",
      credits_completed: student.credits_completed || "",
      credits_total: student.credits_total || "",
      avatar: student.user?.avatar || "",
    });

    setShowForm(true);
  };

  const handleAddStudent = async (e) => {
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
      !formData.gpa ||
      !formData.credits_completed ||
      !formData.credits_total ||
      !formData.major
    ) {
      setErrorMessage("Vui lòng điền đầy đủ tất cả các trường bắt buộc.");
      setSubmitting(false);
      return;
    }
    if (/\d/.test(formData.major)) {
      setErrorMessage("Chuyên ngành không được chứa chữ số!");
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
    const gpaNum = parseFloat(formData.gpa);
    if (
      isNaN(gpaNum) ||
      gpaNum < 0 ||
      gpaNum > 4 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.gpa)
    ) {
      setErrorMessage("GPA không hợp lệ.");
      setSubmitting(false);
      return;
    }

    if (!/^[1-9]\d*$/.test(formData.credits_completed)) {
      setErrorMessage(`Số tín chỉ hoàn thành không hợp lệ.`);
      setSubmitting(false);
      return;
    }

    if (Number(formData.credits_completed) > Number(formData.credits_total)) {
      setErrorMessage(
        `Số tín chỉ hoàn thành không được vượt quá tổng số tín chỉ.`
      );
      setSubmitting(false);
      return;
    }

    const formDataToSend = new FormData();
    formDataToSend.append("id", formData.id);
    formDataToSend.append("fullname", formData.fullname);
    formDataToSend.append("username", formData.username);
    formDataToSend.append("email", formData.email);
    formDataToSend.append("phone", formData.phone);
    formDataToSend.append("major", formData.major);
    formDataToSend.append("gpa", formData.gpa);
    formDataToSend.append("credits_completed", formData.credits_completed);
    formDataToSend.append("credits_total", formData.credits_total);

    try {
      await axios.post("http://localhost:8080/api/student", formDataToSend, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Thêm student thành công!");
      resetFormAndHide();
      fetchStudents();
    } catch (error) {
      console.error("Error adding student:", error.response?.data || error);
      setErrorMessage(
        `Lỗi khi thêm sinh viên: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      setErrorMessage("Bạn cần đăng nhập!");
      return;
    }

    if (!formData.fullname || !formData.major) {
      return setErrorMessage("Vui lòng điền đầy đủ các trường bắt buộc.");
    }
    if (/\d/.test(formData.major)) {
      setErrorMessage("Chuyên ngành không được chứa chữ số!");
      return;
    }
    if (!/^0\d{9}$/.test(formData.phone)) {
      setErrorMessage(
        "Số điện thoại phải đúng 10 số, bắt đầu bằng 0 và chỉ chứa chữ số!"
      );
      setSubmitting(false);
      return;
    }
    const gpaNum = parseFloat(formData.gpa);
    if (
      isNaN(gpaNum) ||
      gpaNum < 0 ||
      gpaNum > 4 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.gpa)
    ) {
      setErrorMessage("GPA không hợp lệ.");
      return;
    }

    if (!/^[1-9]\d*$/.test(formData.credits_completed)) {
      setErrorMessage(`Số tín chỉ hoàn thành không hợp lệ.`);
      setSubmitting(false);
      return;
    }

    if (Number(formData.credits_completed) > Number(formData.credits_total)) {
      setErrorMessage(
        `Số tín chỉ hoàn thành không được vượt quá tổng số tín chỉ.`
      );
      setSubmitting(false);
      return;
    }

    const formDataToSend = new FormData();

    formDataToSend.append("fullname", formData.fullname);
    formDataToSend.append("username", formData.username);
    formDataToSend.append("email", formData.email);
    formDataToSend.append("phone", formData.phone);
    formDataToSend.append("major", formData.major);
    formDataToSend.append("gpa", formData.gpa);
    formDataToSend.append("credits_completed", formData.credits_completed);
    formDataToSend.append("credits_total", formData.credits_total);

    try {
      await axios.put(
        `http://localhost:8080/api/student/${editStudent.id}`,
        formDataToSend,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Cập nhật student thành công!");
      resetFormAndHide();
      fetchStudents();
    } catch (error) {
      console.error("Error updating student:", error.response?.data || error);
      setErrorMessage(
        `Lỗi khi cập nhật sinh viên: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa student này?")) return;
    try {
      const token = localStorage.getItem("token");

      await axios.delete(`http://localhost:8080/api/student/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa student thành công!");
      fetchStudents();
    } catch (error) {
      console.error("Error deleting student:", error);
      setErrorMessage(
        `Lỗi khi xóa sinh viên: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };

  const handleRestoreStudent = async (id) => {
    if (!window.confirm("Bạn có chắc muốn khôi phục sinh viên này?")) return;
    try {
      const token = localStorage.getItem("token");

      await axios.patch(
        `http://localhost:8080/api/student/${id}/restore`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSuccessMessage("Khôi phục sinh viên thành công!");
      fetchStudents();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi khôi phục sinh viên: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const filteredStudents = students.filter((student) => {
    const keyword = searchTerm.toLowerCase();
    return (
      student.user?.fullname?.toLowerCase().includes(keyword) ||
      student.id?.toLowerCase().includes(keyword)
    );
  });

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentStudents = filteredStudents.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [totalPages, currentPage]);

  // const handleImportSubmit = async () => {
  //   if (!importFile) {
  //     setErrorMessage("Vui lòng chọn file CSV/Excel để import");
  //     return;
  //   }
  //   const token = localStorage.getItem("token");

  //   const formData = new FormData();
  //   formData.append("file", importFile);

  //   try {
  //     await axios.post("http://localhost:8080/api/student/import", formData, {
  //       headers: {
  //         "Content-Type": "multipart/form-data",
  //         Authorization: `Bearer ${token}`,
  //       },
  //     });
  //     setSuccessMessage("Import thành công!");
  //     fetchStudents();
  //   } catch (error) {
  //     console.error("Error importing students:", error);
  //     setErrorMessage("Import thất bại!");
  //   }
  // };

  const handleImportSubmit = async () => {
    if (!importFile) {
      setErrorMessage("Vui lòng chọn file CSV/Excel để import");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", importFile);

    try {
      const res = await axios.post(
        "http://localhost:8080/api/student/import",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const { imported, skipped, errors } = res.data;

      if (imported > 0) {
        setSuccessMessage(
          `Import thành công! Đã thêm mới ${imported} sinh viên.`
        );
      }

      if (errors && errors.length > 0) {
        const errorList = (
          <div className="text-start">
            <strong>Có {errors.length} dòng bị bỏ qua do lỗi:</strong>
            <ul
              className="mb-0 mt-2 ps-3"
              style={{ maxHeight: "200px", overflowY: "auto" }}
            >
              {errors.map((err, index) => (
                <li key={index}>{err}</li>
              ))}
            </ul>
          </div>
        );
        setErrorMessage(errorList);
      } else if (imported === 0 && skipped === 0) {
        setErrorMessage("File không có dữ liệu hợp lệ nào.");
      }

      fetchStudents();
      setImportFile(null);
    } catch (error) {
      console.error("Error importing students:", error);
      const msg =
        error.response?.data?.message || "Import thất bại do lỗi server!";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };
  const handleAssignMentor = async (studentId, mentorId) => {
    if (!studentId || !mentorId) {
      setErrorMessage("Vui lòng chọn sinh viên và cố vấn học tập!");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "http://localhost:8080/api/student/assign-mentor",
        { studentId, mentorId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage(" Gán CVHT thành công!");
      setErrorMessage("");
      fetchStudents();
    } catch (err) {
      console.error("Gán CVHT thất bại:", err);
      setErrorMessage("Gán CVHT thất bại!");
      setSuccessMessage("");
    }
  };

  const handleExportExcel = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setErrorMessage("Bạn cần đăng nhập!");
        return;
      }

      const res = await axios.get("http://localhost:8080/api/student/export", {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "students.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error exporting students:", error);
      setErrorMessage(
        `Xuất danh sách thất bại: ${
          error.response?.data?.message || error.message
        }`
      );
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
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="text-success fw-bold mb-0 ">DANH SÁCH SINH VIÊN</h4>

        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-auto flex-grow-1">
            <input
              type="text"
              className="form-control"
              placeholder="Tìm kiếm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-auto">
            <label className="btn btn-outline-success w-100 mb-0">
              <i className="bi bi-file-earmark-arrow-up me-1"></i> Import
              <input
                type="file"
                accept=".csv,.xlsx"
                hidden
                onChange={handleImportChange}
              />
            </label>
          </div>
          <div className="col-6 col-md-auto">
            <button
              className="btn btn-success w-100"
              disabled={!importFile}
              onClick={handleImportSubmit}
            >
              Tải lên
            </button>
          </div>
          <div className="col-6 col-md-auto">
            <button
              className="btn btn-success w-100"
              onClick={handleExportExcel}
            >
              <i className="bi bi-file-earmark-excel-fill me-2"></i>
              Xuất danh sách
            </button>
          </div>
          <div className="col-6 col-md-auto">
            <button
              className="btn btn-success w-100"
              onClick={handleToggleForm}
            >
              <i className="bi bi-plus-lg me-1"></i> Thêm sinh viên
            </button>
          </div>
        </div>
      </div>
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
      <Modal show={showForm} onHide={resetFormAndHide} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {editStudent ? "Cập nhật sinh viên" : "Thêm sinh viên"}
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
          <form onSubmit={editStudent ? handleUpdateStudent : handleAddStudent}>
            <div className="text-center mb-3">
              <img
                src="https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                alt="default-avatar"
                className="rounded-circle border border-3 border-white shadow-sm"
                style={{ width: "120px", height: "120px", objectFit: "cover" }}
              />
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">MSSV</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập MSSV..."
                  name="id"
                  value={formData.id}
                  onChange={handleChange}
                  readOnly={!!editStudent}
                  required
                />
              </div>
              <div className="col-md-6">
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
              <div className="col-md-6">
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
              <div className="col-md-6">
                <label className="form-label fw-semibold">Chuyên ngành</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập chuyên ngành..."
                  name="major"
                  value={formData.major}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">GPA</label>
                <input
                  type="text"
                  className="form-control"
                  name="gpa"
                  placeholder="Nhập GPA..."
                  value={formData.gpa}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  Tín chỉ đã hoàn thành
                </label>
                <input
                  type="text"
                  className="form-control"
                  name="credits_completed"
                  placeholder="Nhập số tín chỉ hoàn thành..."
                  value={formData.credits_completed}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Tổng số tín chỉ</label>
              <input
                type="text"
                className="form-control"
                name="credits_total"
                placeholder="Nhập số tín chỉ hoàn thành..."
                value={formData.credits_total}
                onChange={handleChange}
                required
                readOnly
              />
            </div>

            <div className="d-flex justify-content-end mt-3">
              <button
                type="button"
                className="btn btn-outline-secondary me-2"
                onClick={resetFormAndHide}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn btn-success"
                disabled={submitting}
              >
                {submitting ? "Đang lưu..." : editStudent ? "Cập nhật" : "Lưu"}
              </button>
            </div>
          </form>
        </Modal.Body>
      </Modal>

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-success">
            <tr className="text-center align-middle">
              <th style={{ width: "15%" }}>STT</th>
              <th style={{ width: "25%" }}>Thông tin sinh viên</th>
              <th style={{ width: "25%" }}>Thông tin học tập</th>
              <th style={{ width: "20%" }}>Nhận xét riêng của cố vấn</th>
              <th style={{ width: "15%" }}></th>
            </tr>
          </thead>

          <tbody>
            {currentStudents.length > 0 ? (
              currentStudents.map((student, idx) => (
                <tr key={student.id} className="align-middle">
                  <td className="text-center">{startIndex + idx + 1}</td>

                  <td>
                    <div className="d-flex align-items-center">
                      <img
                        src={
                          student.user?.avatar ||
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
                          {student.user?.fullname || "Chưa có tên"}
                        </h6>
                        <small className="text-muted d-block">
                          MSSV: {student.id}
                        </small>
                        <small className="text-muted d-block">
                          Username: {student.user?.username || "-"}
                        </small>
                        <small className="text-muted d-block">
                          Gmail: {student.user?.email || "-"}
                        </small>
                        <small className="text-muted">
                          SĐT: {student.user?.phone || "-"}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td className="text-center">
                    <div>
                      <small className="text-muted d-block">
                        Chuyên ngành: <strong>{student.major || "-"}</strong>
                      </small>
                      <small className="text-muted d-block">
                        Mục tiêu: <strong>{student.topic || "-"}</strong>
                      </small>
                      <small className="text-muted">
                        Chủ đề: <strong>{student.goal || "-"}</strong>
                      </small>

                      <div className="text-muted small mb-2">
                        {editingMentorId === student.id ? (
                          <div
                            className="d-flex gap-2 align-items-center justify-content-center"
                            onBlur={(e) => {
                              if (!e.currentTarget.contains(e.relatedTarget)) {
                                setEditingMentorId(null);
                              }
                            }}
                            tabIndex={-1}
                          >
                            <select
                              className="form-select form-select-sm"
                              style={{ width: "150px" }}
                              autoFocus
                              value={
                                student.tempMentorId ||
                                student.mainMentor?.id ||
                                ""
                              }
                              onChange={(e) => {
                                const selectedMentor = e.target.value;
                                setStudents((prev) =>
                                  prev.map((s) =>
                                    s.id === student.id
                                      ? { ...s, tempMentorId: selectedMentor }
                                      : s
                                  )
                                );
                              }}
                            >
                              <option value="">-- Chọn CVHT --</option>
                              {mentors.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.user?.fullname || "Không tên"}
                                </option>
                              ))}
                            </select>
                            <button
                              className="btn btn-sm btn-outline-success"
                              disabled={!student.tempMentorId}
                              onClick={() => {
                                handleAssignMentor(
                                  student.id,
                                  student.tempMentorId
                                );
                                setEditingMentorId(null);
                              }}
                            >
                              Lưu
                            </button>
                          </div>
                        ) : student.mainMentor ? (
                          <span
                            title="Nhấp đúp để đổi CVHT"
                            style={{ cursor: "pointer" }}
                            onDoubleClick={() => setEditingMentorId(student.id)}
                          >
                            CVHT: {student.mainMentor.user?.fullname}
                          </span>
                        ) : (
                          <div className="d-flex gap-2 align-items-center justify-content-center">
                            <select
                              className="form-select form-select-sm"
                              style={{ width: "150px" }}
                              value={student.tempMentorId || ""}
                              onChange={(e) => {
                                const selectedMentor = e.target.value;
                                setStudents((prev) =>
                                  prev.map((s) =>
                                    s.id === student.id
                                      ? { ...s, tempMentorId: selectedMentor }
                                      : s
                                  )
                                );
                              }}
                            >
                              <option value="">Chọn CVHT</option>
                              {mentors.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.user?.fullname || "Không tên"}
                                </option>
                              ))}
                            </select>
                            <button
                              className="btn btn-sm btn-outline-primary"
                              disabled={!student.tempMentorId}
                              onClick={() =>
                                handleAssignMentor(
                                  student.id,
                                  student.tempMentorId
                                )
                              }
                            >
                              Gán
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <span className="badge bg-warning text-dark me-1">
                          GPA: {student.gpa ?? "0.0"}
                        </span>
                        <span className="badge bg-secondary me-1">
                          TC: {student.credits_completed ?? 0}/
                          {student.credits_total ?? 0}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="text-center">{student.mentor_note || "-"}</td>

                  <td className="text-center">
                    {student.isDeleted ? (
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => handleRestoreStudent(student.id)}
                        title="Khôi phục sinh viên"
                      >
                        <i className="bi bi-arrow-counterclockwise"></i>
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn btn-sm btn-outline-success me-2"
                          onClick={() => handleEditClick(student)}
                          title="Sửa sinh viên"
                        >
                          <i className="bi bi-pencil-square"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDeleteStudent(student.id)}
                          title="Xóa sinh viên"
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
                <td colSpan="4" className="text-center text-muted py-3">
                  Không có student nào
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
    </div>
  );
}

export default StudentPage;
