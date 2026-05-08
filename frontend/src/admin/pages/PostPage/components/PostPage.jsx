import React, { useEffect, useState } from "react";
import axios from "axios";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

function PostPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postFormData, setPostFormData] = useState({
    title: "",
    content: "",
    subTopicId: "",
  });
  const [showForm, setShowForm] = useState(false);
  const [editPost, setEditPost] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [subTopics, setSubTopics] = useState([]);
  const [showHideModal, setShowHideModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [hideReason, setHideReason] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 6;

  useEffect(() => {
    fetchPosts();
    fetchSubTopics();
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

  const fetchPosts = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      const token = user?.token;
      const res = await axios.get("http://localhost:8080/api/post", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(res.data.data);
    } catch (error) {
      console.error("Error fetching posts:", error);
      setErrorMessage("Không tải được danh sách bài viết. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubTopics = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/subtopic", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSubTopics(res.data.data);
    } catch (error) {
      console.error("Error fetching subTopics:", error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPostFormData({ ...postFormData, [name]: value });

    setErrorMessage("");
  };

  const resetForm = () => {
    setPostFormData({ title: "", content: "", subTopicId: "" });
    setShowForm(false);
    setErrors({});
    setErrorMessage("");
    setEditPost(null);
  };

  const handleAddPost = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      const token = user?.token;
      const userId = user?.id;
      if (!token || !userId) {
        setErrorMessage("Bạn cần đăng nhập!");
        setSubmitting(false);
        return;
      }

      await axios.post(
        "http://localhost:8080/api/post",
        {
          title: postFormData.title,
          content: postFormData.content,
          subTopicId: postFormData.subTopicId,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSuccessMessage("Thêm post thành công!");
      resetForm();
      fetchPosts();
    } catch (error) {
      console.error("Error adding post:", error);
      setErrorMessage(
        `Lỗi khi thêm post: ${error.response?.data?.message || error.message}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePost = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      const token = user?.token;

      await axios.put(
        `http://localhost:8080/api/post/${editPost.id}`,
        {
          title: postFormData.title,
          content: postFormData.content,
          subTopicId: postFormData.subTopicId,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccessMessage("Cập nhật post thành công!");
      resetForm();
      fetchPosts();
    } catch (error) {
      console.error("Error updating post:", error);
      setErrorMessage(
        `Lỗi khi cập nhật post: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (post) => {
    setEditPost(post);
    setPostFormData({
      title: post.title || "",
      content: post.content || "",
      subTopicId: post.subTopic?.id || "",
    });
    setShowForm(true);
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa post này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8080/api/post/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa post thành công!");
      fetchPosts();
    } catch (error) {
      console.error("Error deleting post:", error);
      setErrorMessage(
        `Lỗi khi xóa post: ${error.response?.data?.message || error.message}`
      );
    }
  };

  const filteredPosts = posts.filter((post) =>
    post.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastPost = currentPage * postsPerPage;
  const indexOfFirstPost = indexOfLastPost - postsPerPage;
  const currentPosts = filteredPosts.slice(indexOfFirstPost, indexOfLastPost);

  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    );
  }
  const handleRestorePost = async (id) => {
    if (!window.confirm("Bạn có chắc muốn khôi phục bài viết này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `http://localhost:8080/api/post/${id}/restore`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSuccessMessage("Khôi phục bài viết thành công!");
      fetchPosts();
    } catch (error) {
      setErrorMessage(
        `Lỗi khi khôi phục bài viết: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };
  const handleTogglePost = async (post, reason = null) => {
    try {
      const token = localStorage.getItem("token");

      if (!post.isActive) {
        await axios.put(
          `http://localhost:8080/api/post/toggle/${post.id}`,
          { reasonHide: null },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setSuccessMessage("Bài viết đã được hiển thị lại!");
        fetchPosts();
        return;
      }

      if (reason === null) {
        setSelectedPost(post);
        setShowHideModal(true);
        return;
      }

      await axios.put(
        `http://localhost:8080/api/post/toggle/${post.id}`,
        { reasonHide: reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Bài viết đã được ẩn!");
      fetchPosts();
    } catch (error) {
      console.error("Error toggling post:", error);
      setErrorMessage(
        `Lỗi khi thay đổi trạng thái: ${
          error.response?.data?.message || error.message
        }`
      );
    }
  };

  return (
    <div className="container my-4">
      <div className="d-flex justify-content-between align-items-center">
        <h4 className="text-success fw-bold">DANH SÁCH BÀI VIẾT</h4>
        <div className="filter-controls mb-3">
          <input
            type="text"
            className="form-control"
            placeholder="Tìm kiếm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: "300px" }}
          />
          <button
            className="btn btn-success"
            onClick={() => {
              setEditPost(null);
              setShowForm(true);
            }}
          >
            <i className="bi bi-plus-lg me-1"></i> Thêm bài viết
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

      <Modal show={showForm} onHide={resetForm} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {editPost ? "Cập nhật bài viết" : "Thêm bài viết"}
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

          <form onSubmit={editPost ? handleUpdatePost : handleAddPost}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Tiêu đề</label>
              <input
                type="text"
                className={`form-control ${errors.title ? "is-invalid" : ""}`}
                name="title"
                value={postFormData.title}
                onChange={handleChange}
                required
              />
              {errors.title && (
                <div className="invalid-feedback">{errors.title}</div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Nội dung</label>
              <textarea
                className={`form-control ${errors.content ? "is-invalid" : ""}`}
                name="content"
                value={postFormData.content}
                onChange={handleChange}
                required
              ></textarea>
              {errors.content && (
                <div className="invalid-feedback">{errors.content}</div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Chọn tiểu mục</label>
              <select
                className="form-select"
                name="subTopicId"
                value={postFormData.subTopicId}
                onChange={handleChange}
                required
              >
                <option value="">Chọn tiểu mục</option>
                {subTopics.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.title}
                  </option>
                ))}
              </select>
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
                {submitting ? "Đang lưu..." : editPost ? "Cập nhật" : "Lưu"}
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
          <Modal.Title>Nhập lý do ẩn bài viết</Modal.Title>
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
          <label className="form-label">Lý do ẩn bài viết</label>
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
                setErrorMessage("Vui lòng nhập lý do trước khi ẩn bài!");
                return;
              }
              handleTogglePost(selectedPost, hideReason.trim());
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
              <th>Tiêu đề</th>
              <th>Nội dung</th>
              <th>Người đăng</th>
              <th>Tiểu mục</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {currentPosts.length > 0 ? (
              currentPosts.map((post) => (
                <tr key={post.id} className="text-center">
                  <td>{post.id}</td>
                  <td>{post.title}</td>
                  <td>{post.content}</td>
                  <td>{post.user?.fullname || "N/A"}</td>
                  <td>{post.subTopic?.title || "N/A"}</td>
                  <td>
                    {post.isActive ? (
                      <span className="badge bg-success">Đang hiển thị</span>
                    ) : (
                      <span
                        className="badge bg-secondary"
                        title={post.reasonHide || "Không có lý do"}
                        style={{ cursor: "pointer" }}
                      >
                        Đã ẩn
                      </span>
                    )}
                    {!post.isActive && post.reasonHide && (
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "rgba(231, 21, 21, 0.76)",
                        }}
                      >
                        Lý do:{" "}
                        {post.reasonHide.length > 30
                          ? post.reasonHide.slice(0, 30) + "..."
                          : post.reasonHide}
                      </div>
                    )}
                  </td>

                  <td>
                    <button
                      className="btn btn-sm btn-outline-success me-2"
                      onClick={() => handleEditClick(post)}
                      title="Sửa bài viết"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    {post.isDeleted ? (
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => handleRestorePost(post.id)}
                        title="Khôi phục bài viết"
                      >
                        <i className="bi bi-arrow-counterclockwise"></i>
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn btn-sm btn-outline-danger me-2"
                          onClick={() => handleDeletePost(post.id)}
                          title="Xóa bài viết"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                        <button
                          className={`btn btn-sm ${
                            post.isActive
                              ? "btn-outline-danger"
                              : "btn-outline-success"
                          }`}
                          title={
                            post.isActive
                              ? "Ẩn bài viết"
                              : "Hiển thị lại bài viết"
                          }
                          onClick={() => handleTogglePost(post)}
                        >
                          <i
                            className={
                              post.isActive
                                ? "bi bi-eye-slash-fill"
                                : "bi bi-eye-fill"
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
                <td colSpan="7" className="text-center text-muted py-3">
                  Không có post nào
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

export default PostPage;
