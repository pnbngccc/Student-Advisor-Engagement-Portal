import React, { useEffect, useState } from "react";
import axios from "axios";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

function TopicPage() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [topicFormData, setTopicFormData] = useState({ title: "", view: "" });
  const [showForm, setShowForm] = useState(false);
  const [editTopic, setEditTopic] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [subTopicCounts, setSubTopicCounts] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const topicsPerPage = 6;
  useEffect(() => {
    fetchTopics();
  }, []);

  useEffect(() => {
    if (topics.length > 0) {
      fetchSubTopicCounts();
    }
  }, [topics]);

  useEffect(() => {
    if (successMessage || errorMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
        setErrorMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, errorMessage]);

  const fetchTopics = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/topic", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setTopics(res.data.data);
    } catch (error) {
      console.error("Error fetching topics:", error);
      setErrorMessage("Không tải được danh sách chủ đề. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubTopicCounts = async () => {
    try {
      const counts = {};
      for (const topic of topics) {
        const res = await axios.get(
          `http://localhost:8080/api/topic/${topic.id}/count`
        );
        counts[topic.id] = res.data.total_subTopic;
      }
      setSubTopicCounts(counts);
    } catch (error) {
      console.error("Error fetching subtopic counts:", error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTopicFormData({ ...topicFormData, [name]: value });
  };

  const resetForm = () => {
    setTopicFormData({ title: "", view: "" });
    setEditTopic(null);
    setShowForm(false);

    setErrorMessage("");
  };

  const handleAddTopic = async (e) => {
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

      await axios.post("http://localhost:8080/api/topic", topicFormData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setSuccessMessage("Thêm chủ đề thành công!");
      resetForm();
      fetchTopics();
    } catch (error) {
      console.error("Error adding topic:", error);
      setErrorMessage(
        `Lỗi khi thêm chủ đề: ${error.response?.data?.message || error.message}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateTopic = async (e) => {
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
        `http://localhost:8080/api/topic/${editTopic.id}`,
        topicFormData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccessMessage("Cập nhật chủ đề thành công!");
      resetForm();
      fetchTopics();
    } catch (error) {
      console.error("Error updating chủ đề:", error);
      setErrorMessage(
        `Lỗi khi cập nhật chủ đề: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (topic) => {
    setEditTopic(topic);
    setTopicFormData({ title: topic.title || "", view: topic.view || "" });
    setShowForm(true);
  };

  const handleDeleteTopic = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa chủ đề này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8080/api/topic/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa chủ đề thành công!");
      fetchTopics();
    } catch (error) {
      console.error("Error deleting topic:", error);
      setErrorMessage(
        `Lỗi khi xóa chủ đề: ${error.response?.data?.message || error.message}`
      );
    }
  };
  const handleRestoreTopic = async (id) => {
    if (!window.confirm("Bạn có chắc muốn khôi phục chủ đề này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `http://localhost:8080/api/topic/${id}/restore`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSuccessMessage("Khôi phục chủ đề thành công!");
      fetchTopics();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi khôi phục chủ đề: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };

  const handleToggleTopic = async (id, isActive) => {
    const confirmMsg = isActive
      ? "Bạn có chắc muốn ẩn chủ đề này không?"
      : "Bạn có muốn hiển thị lại chủ đề này không?";
    if (!window.confirm(confirmMsg)) return;

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:8080/api/topic/toggle/${id}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSuccessMessage(
        `Chủ đề đã được ${isActive ? "ẩn" : "hiển thị lại"} thành công!`
      );
      fetchTopics();
    } catch (error) {
      console.error("Error toggling topic:", error);
      setErrorMessage(
        `Lỗi khi thay đổi trạng thái: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };

  
  const filteredTopics = topics.filter((topic) =>
    topic.title.toLowerCase().includes(searchTerm.toLowerCase())
  );


  const indexOfLastTopic = currentPage * topicsPerPage;
  const indexOfFirstTopic = indexOfLastTopic - topicsPerPage;
  const currentTopics = filteredTopics.slice(
    indexOfFirstTopic,
    indexOfLastTopic
  );
  const totalPages = Math.ceil(filteredTopics.length / topicsPerPage);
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
        <h4 className="text-success fw-bold">DANH SÁCH CHỦ ĐỀ</h4>
        <div className="filter-controls mb-3">
          <input
            type="text"
            className="form-control"
            placeholder="Tìm kiếm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: "300px" }}
          />
          <button className="btn btn-success" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg me-1"></i>Thêm chủ đề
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
            {editTopic ? "Cập nhật chủ đề" : "Thêm chủ đề"}
          </Modal.Title>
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
          <form onSubmit={editTopic ? handleUpdateTopic : handleAddTopic}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Tên chủ đề</label>
              <input
                type="text"
                className="form-control"
                name="title"
                value={topicFormData.title}
                onChange={handleChange}
                required
              />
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
                {submitting ? "Đang lưu..." : editTopic ? "Cập nhật" : "Lưu"}
              </button>
            </div>
          </form>
        </Modal.Body>
      </Modal>

     
      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-success text-center">
            <tr>
              <th>ID</th>
              <th>Chủ đề</th>
              <th>Lượt xem</th>
              <th>Số lượng mục con</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {currentTopics.length > 0 ? (
              currentTopics.map((topic) => (
                <tr key={topic.id} className="text-center">
                  <td>{topic.id}</td>
                  <td>{topic.title}</td>
                  <td>{topic.view}</td>
                  <td>{subTopicCounts[topic.id] ?? "..."}</td>
                  <td>
                    {topic.isActive ? (
                      <span className="badge bg-success">Đang hiển thị</span>
                    ) : (
                      <span className="badge bg-secondary">Đã ẩn</span>
                    )}
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-success me-2"
                      onClick={() => handleEditClick(topic)}
                      title="Sửa chủ đề"
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>
                    {topic.isDeleted ? (
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => handleRestoreTopic(topic.id)}
                        title="Khôi phục chủ đề"
                      >
                        <i className="bi bi-arrow-counterclockwise"></i>
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn btn-sm btn-outline-danger me-2"
                          onClick={() => handleDeleteTopic(topic.id)}
                          title="Xóa chủ đề"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                        <button
                          className={`btn btn-sm  ${
                            topic.isActive
                              ? "btn-outline-danger"
                              : "btn-outline-success"
                          }`}
                          onClick={() =>
                            handleToggleTopic(topic.id, topic.isActive)
                          }
                          title={topic.isActive ? "Ẩn chủ đề" : "Hiển thị lại"}
                        >
                          <i
                            className={
                              topic.isActive ? "bi bi-eye-slash" : "bi bi-eye"
                            }
                          ></i>
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center text-muted py-3">
                  Không có topic nào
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

export default TopicPage;
