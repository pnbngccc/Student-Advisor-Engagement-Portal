import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

function SubTopicPage() {
  const [subtopics, setsubTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subtopicFormData, setsubTopicFormData] = useState({
    title: "",
    topicId: "",
    status: "pending",
  });
  const [showForm, setShowForm] = useState(false);
  const [editsubTopic, setEditsubTopic] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [subTopicCounts, setSubTopicCounts] = useState({});
  const [topics, setTopics] = useState([]);
  const [editingStatusId, setEditingStatusId] = useState(null);
  const wrapperRef = useRef(null);
  const modalRef = useRef(null);
  const [showHideModal, setShowHideModal] = useState(false);
  const [hideReason, setHideReason] = useState("");
  const [selectedSubTopic, setSelectedSubTopic] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        editingStatusId &&
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setEditingStatusId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [editingStatusId]);

  useEffect(() => {
    const handleClickOutsideModal = (event) => {
      if (
        showForm &&
        modalRef.current &&
        !modalRef.current.contains(event.target)
      ) {
        resetForm();
      }
    };
    document.addEventListener("mousedown", handleClickOutsideModal);
    return () =>
      document.removeEventListener("mousedown", handleClickOutsideModal);
  }, [showForm]);

  useEffect(() => {
    if (subtopics.length > 0) {
      fetchSubTopicCounts();
    }
  }, [subtopics]);

  const fetchSubTopicCounts = async () => {
    try {
      const counts = {};
      for (const topic of subtopics) {
        const res = await axios.get(
          `http://localhost:8080/api/subtopic/${topic.id}/count`
        );
        counts[topic.id] = res.data.total_posts;
      }
      setSubTopicCounts(counts);
    } catch (error) {
      console.error("Error fetching subtopic counts:", error);
    }
  };

  const fetchTopics = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/topic", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTopics(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (error) {
      console.error("Error fetching topics:", error);
      setErrorMessage("Không tải được danh sách tiểu mục. Vui lòng thử lại!");
    }
  };

  useEffect(() => {
    fetchTopics();
    fetchsubTopics();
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

  const fetchsubTopics = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get("http://localhost:8080/api/subtopic", {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
        },
      });
      setsubTopics(res.data.data);
    } catch (error) {
      console.error("Error fetching subtopics:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setsubTopicFormData({ ...subtopicFormData, [name]: value });
  };

  const resetForm = () => {
    setsubTopicFormData({
      title: "",
      topicId: "",
      status: "pending",
    });
    setEditsubTopic(null);
    setShowForm(false);
    setErrorMessage("");
    setErrors({});
  };

  const handleAddsubTopic = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setErrorMessage("Bạn cần đăng nhập!");
        setSubmitting(false);
        return;
      }
      await axios.post("http://localhost:8080/api/subtopic", subtopicFormData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Thêm subtopic thành công!");
      resetForm();
      fetchsubTopics();
    } catch (error) {
      console.error("Error adding subtopic:", error);
      setErrorMessage(
        `Lỗi khi thêm subtopic: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatesubTopic = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setErrorMessage("Bạn cần đăng nhập!");
        setSubmitting(false);
        return;
      }
      await axios.put(
        `http://localhost:8080/api/subtopic/${editsubTopic.id}`,
        subtopicFormData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Cập nhật subtopic thành công!");
      resetForm();
      fetchsubTopics();
    } catch (error) {
      console.error("Error updating subtopic:", error);
      setErrorMessage(
        `Lỗi khi cập nhật subtopic: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (subtopic) => {
    setEditsubTopic(subtopic);
    setsubTopicFormData({
      title: subtopic.title || "",
      topicId: subtopic.topicId || "",
      status: subtopic.status || "pending",
    });
    setShowForm(true);
  };

  const handleTogglesubTopic = async (id, isActive, reasonHide = null) => {
    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `http://localhost:8080/api/subtopic/toggle/${id}`,
        { reasonHide },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSuccessMessage(
        `Tiểu mục đã được ${isActive ? "ẩn" : "hiển thị lại"} thành công!`
      );
      fetchsubTopics();
    } catch (error) {
      console.error("Error toggling subtopic visibility:", error);
      setErrorMessage(
        `Lỗi khi thay đổi trạng thái tiểu mục: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const handleDeletesubTopic = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa tiểu mục này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8080/api/subtopic/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa tiểu mục thành công!");
      // fetchTopics();
      fetchsubTopics();
    } catch (error) {
      console.error("Error deleting subtopic:", error);
      setErrorMessage(
        `Lỗi khi xóa tiểu mục: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const handleRestoresubTopic = async (id) => {
    if (!window.confirm("Bạn có chắc muốn khôi phục tiểu mục này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `http://localhost:8080/api/subtopic/${id}/restore`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSuccessMessage("Khôi phục tiểu mục thành công!");
      fetchsubTopics();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi khôi phục tiểu mục: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const filteredsubTopics = subtopics.filter((subtopic) => {
    const matchTitle = subtopic.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchStatus =
      filterStatus === "all" || subtopic.status === filterStatus;
    return matchTitle && matchStatus;
  });

  const totalPages = Math.ceil(filteredsubTopics.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentSubTopics = filteredsubTopics.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  const handleEditStatusClick = (subtopic) => {
    if (JSON.parse(localStorage.getItem("user"))?.role !== "admin") return;
    setEditingStatusId(subtopic.id);
  };

  const handleStatusChange = async (e, subtopicId) => {
    const newStatus = e.target.value;
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `http://localhost:8080/api/subtopic/${subtopicId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingStatusId(null);
      setSuccessMessage("Cập nhật trạng thái thành công!");
      fetchsubTopics();
    } catch (error) {
      console.error("Error updating status:", error);
      setErrorMessage(
        `Lỗi khi cập nhật trạng thái: ${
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
      <div className="d-flex justify-content-between align-items-center">
        <h4 className="text-success fw-bold mb-0">DANH SÁCH TIỂU MỤC</h4>
        <div className="filter-controls mb-3">
          <input
            type="text"
            className="form-control"
            placeholder="Tìm kiếm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: "250px" }}
          />

          <select
            className="form-select"
            style={{ width: "180px" }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Bị từ chối</option>
          </select>

          <button
            className="btn btn-success"
            onClick={() => {
              setEditsubTopic(null);
              setShowForm(true);
            }}
          >
            <i className="bi bi-plus-lg me-1"></i> Thêm tiểu mục
          </button>
        </div>
      </div>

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
      <Modal show={showForm} onHide={resetForm} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {editsubTopic ? "Cập nhật tiểu mục" : "Thêm tiểu mục"}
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

          <form
            onSubmit={editsubTopic ? handleUpdatesubTopic : handleAddsubTopic}
          >
            <div className="mb-3">
              <label className="form-label fw-semibold">Tên tiểu mục</label>
              <input
                type="text"
                className={`form-control ${errors.title ? "is-invalid" : ""}`}
                name="title"
                value={subtopicFormData.title}
                onChange={handleChange}
                required
              />
              {errors.title && (
                <div className="invalid-feedback">{errors.title}</div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Chọn chủ đề</label>
              <select
                className={`form-select ${errors.topicId ? "is-invalid" : ""}`}
                name="topicId"
                value={subtopicFormData.topicId}
                onChange={handleChange}
                required
              >
                <option value="">-- Chọn chủ đề --</option>
                {Array.isArray(topics) &&
                  topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.title}
                    </option>
                  ))}
              </select>
              {errors.topicId && (
                <div className="invalid-feedback">{errors.topicId}</div>
              )}
            </div>

            <div className="d-flex justify-content-end mt-3">
              <button
                type="button"
                className="btn btn-outline-secondary me-2"
                onClick={resetForm}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn btn-success"
                disabled={submitting}
              >
                {submitting ? "Đang lưu..." : editsubTopic ? "Cập nhật" : "Lưu"}
              </button>
            </div>
          </form>
        </Modal.Body>
      </Modal>

      <Modal
        show={showHideModal}
        onHide={() => {
          setShowHideModal(false);
          setHideReason("");
          setErrorMessage("");
        }}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Nhập lý do ẩn tiểu mục</Modal.Title>
        </Modal.Header>
        <Modal.Body>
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
          <label className="form-label">Lý do ẩn tiểu mục</label>
          <input
            type="text"
            className="form-control"
            value={hideReason}
            onChange={(e) => setHideReason(e.target.value)}
            placeholder="Nhập lý do"
          />
        </Modal.Body>
        <Modal.Footer>
          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              setShowHideModal(false);
              setHideReason("");
              setErrorMessage("");
            }}
          >
            Hủy
          </button>
          <button
            className="btn btn-success"
            onClick={() => {
              if (!hideReason.trim()) {
                setErrorMessage("Vui lòng nhập lý do trước khi ẩn tiểu mục!");
                return;
              }
              handleTogglesubTopic(
                selectedSubTopic.id,
                selectedSubTopic.isActive,
                hideReason.trim()
              );
              setShowHideModal(false);
              setHideReason("");
            }}
          >
            Xác nhận ẩn
          </button>
        </Modal.Footer>
      </Modal>

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-success">
            <tr className="text-center">
              <th>ID</th>
              <th>Tên tiểu mục</th>
              <th>Đăng bởi</th>
              <th>Số lượng bài viết</th>
              <th>Chủ đề</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {currentSubTopics.length > 0 ? (
              currentSubTopics.map((subtopic) => (
                <tr key={subtopic.id} className="text-center">
                  <td>{subtopic.id}</td>
                  <td>{subtopic.title}</td>
                  <td>{subtopic.creator?.fullname || subtopic.createdBy}</td>
                  <td>{subTopicCounts[subtopic.id] ?? "..."}</td>
                  <td>{subtopic.topic?.title || "Không có"}</td>
                  <td>
                    {editingStatusId === subtopic.id ? (
                      <div ref={wrapperRef}>
                        <select
                          className="form-select form-select-sm"
                          value={subtopic.status}
                          onChange={(e) => handleStatusChange(e, subtopic.id)}
                          autoFocus
                        >
                          <option
                            value="pending"
                            disabled={subtopic.status === "pending"}
                          >
                            Chờ duyệt
                          </option>
                          <option
                            value="approved"
                            disabled={subtopic.status === "approved"}
                          >
                            Đã duyệt
                          </option>
                          <option
                            value="rejected"
                            disabled={subtopic.status === "rejected"}
                          >
                            Bị từ chối
                          </option>
                        </select>
                      </div>
                    ) : (
                      <span
                        className={`badge ${
                          subtopic.status === "pending"
                            ? "bg-warning text-dark"
                            : subtopic.status === "approved"
                            ? "bg-success"
                            : "bg-danger"
                        }`}
                        style={{ cursor: "pointer" }}
                        onClick={() => handleEditStatusClick(subtopic)}
                        title="Click để thay đổi trạng thái"
                      >
                        {subtopic.status === "pending"
                          ? "Chờ duyệt"
                          : subtopic.status === "approved"
                          ? "Đã duyệt"
                          : "Bị từ chối"}
                      </span>
                    )}

                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "#6c757d",
                        marginTop: "4px",
                      }}
                    >
                      {subtopic.isActive ? (
                        "Tiểu mục đang hiển thị"
                      ) : (
                        <>
                          <div>Tiểu mục đã ẩn</div>
                          {subtopic.reasonHide && (
                            <div
                              style={{
                                fontSize: "0.8rem",
                                color: "rgba(231, 21, 21, 0.85)",
                                fontStyle: "normal",
                                marginTop: "2px",
                              }}
                            >
                              Lý do: {subtopic.reasonHide}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="d-flex align-items-center justify-content-start gap-2">
                      <button
                        className="btn btn-sm btn-outline-success d-flex align-items-center justify-content-center"
                        title="Sửa tiểu mục"
                        onClick={() => handleEditClick(subtopic)}
                      >
                        <i className="bi bi-pencil-square"></i>
                      </button>

                      {subtopic.isDeleted ? (
                        <button
                          className="btn btn-sm btn-outline-warning"
                          onClick={() => handleRestoresubTopic(subtopic.id)}
                          title="Khôi phục tiểu mục"
                        >
                          <i className="bi bi-arrow-counterclockwise"></i>
                        </button>
                      ) : (
                        <>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeletesubTopic(subtopic.id)}
                            title="Xóa tiểu mục"
                          >
                            <i className="bi bi-trash"></i>
                          </button>

                          <button
                            className={`btn btn-sm ${
                              subtopic.isActive
                                ? "btn-outline-danger"
                                : "btn-outline-success"
                            }`}
                            title={
                              subtopic.isActive
                                ? "Ẩn tiểu mục"
                                : "Hiển thị lại tiểu mục"
                            }
                            onClick={() => {
                              if (subtopic.isActive) {
                                setSelectedSubTopic(subtopic);
                                setShowHideModal(true);
                              } else {
                                handleTogglesubTopic(
                                  subtopic.id,
                                  subtopic.isActive
                                );
                              }
                            }}
                          >
                            <i
                              className={
                                subtopic.isActive
                                  ? "bi bi-eye-slash-fill"
                                  : "bi bi-eye-fill"
                              }
                            ></i>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="text-center text-muted py-3">
                  Không có tiểu mục nào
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

export default SubTopicPage;
