import React, { useEffect, useState } from "react";
import axios from "axios";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

function CommentPage() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [reasonForHiding, setReasonForHiding] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedCommentId, setSelectedCommentId] = useState(null);
  const [replies, setReplies] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const commentsPerPage = 6;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);
  useEffect(() => {
    fetchComments();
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

  useEffect(() => {
    let interval;
    const startPolling = () => {
      interval = setInterval(async () => {
        try {
          const token = localStorage.getItem("token");
          const res = await axios.get("http://localhost:8080/api/comment", {
            headers: { Authorization: `Bearer ${token}` },
          });
          const newComments = res.data.data;
          const isChanged =
            newComments.length !== comments.length ||
            JSON.stringify(newComments.map((c) => c.updatedAt)) !==
              JSON.stringify(comments.map((c) => c.updatedAt));
          if (isChanged) setComments(newComments);

          for (const commentId of Object.keys(replies)) {
            const r = await axios.get(`http://localhost:8080/api/replies`, {
              headers: { Authorization: `Bearer ${token}` },
              params: { commentId },
            });
            const newReplies = r.data.data;
            const oldReplies = replies[commentId] || [];
            const repliesChanged =
              newReplies.length !== oldReplies.length ||
              JSON.stringify(newReplies.map((rep) => rep.updatedAt)) !==
                JSON.stringify(oldReplies.map((rep) => rep.updatedAt));
            if (repliesChanged)
              setReplies((prev) => ({ ...prev, [commentId]: newReplies }));
          }
        } catch (err) {
          console.error("Error polling:", err);
        }
      }, 3000);
    };
    startPolling();
    return () => clearInterval(interval);
  }, [comments, replies]);

  const fetchComments = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:8080/api/comment", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setComments(res.data.data);
      setSuccessMessage("Hiển thị thành công!");
    } catch (error) {
      console.error("Error fetching comments:", error);
      setErrorMessage("Không tải được danh sách bình luận. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  const fetchReplies = async (commentId) => {
    try {

      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:8080/api/replies`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { commentId },
      });
      setReplies((prev) => ({ ...prev, [commentId]: res.data.data }));
    } catch (err) {
      console.error("Error fetching replies:", err);
    }
  };


  const handleToggleComment = (comment) => {
    setSelectedCommentId(comment.id);
    if (comment.isActive) {
      setReasonForHiding("");
      setShowForm(true);
    } else {
      confirmToggleCommentDirect(comment.id);
    }
  };

  const confirmToggleCommentDirect = async (id) => {
    try {
   
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:8080/api/comment/toggle/${id}`,
        { reasonForHiding: "" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Hiển thị bình luận thành công!");
      fetchComments();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Lỗi khi cập nhật trạng thái bình luận"
      );
    }
  };

  const confirmToggleComment = async () => {
    if (!reasonForHiding.trim()) {
      alert("Vui lòng nhập lý do ẩn bình luận.");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:8080/api/comment/toggle/${selectedCommentId}`,
        { reasonForHiding },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Cập nhật trạng thái bình luận thành công!");
      fetchComments();
      resetForm();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Lỗi khi cập nhật trạng thái bình luận"
      );
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Bạn có chắc muốn xóa bình luận này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8080/api/comment/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa bình luận thành công!");
      fetchComments();
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Lỗi khi xóa bình luận");
    }
  };

  const handleRestoreComment = async (commentId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `http://localhost:8080/api/comment/${commentId}/restore`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Khôi phục bình luận thành công!");
      fetchComments();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Lỗi khi khôi phục bình luận"
      );
    }
  };

  const handleDeleteReply = async (replyId, commentId) => {
    if (!window.confirm("Bạn có chắc muốn xóa phản hồi này?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8080/api/replies/${replyId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccessMessage("Xóa phản hồi thành công!");
      fetchReplies(commentId);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Lỗi khi xóa phản hồi");
    }
  };

  const handleRestoreReply = async (replyId, commentId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `http://localhost:8080/api/replies/${replyId}/restore`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccessMessage("Khôi phục phản hồi thành công!");
      fetchReplies(commentId);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Lỗi khi khôi phục phản hồi"
      );
    }
  };

  const resetForm = () => {
    setReasonForHiding("");
    setShowForm(false);
    setSelectedCommentId(null);
  };

  const filteredComments = comments.filter((c) =>
    c.content?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const indexOfLastComment = currentPage * commentsPerPage;
  const indexOfFirstComment = indexOfLastComment - commentsPerPage;
  const currentComments = filteredComments.slice(
    indexOfFirstComment,
    indexOfLastComment
  );
  const totalPages = Math.ceil(filteredComments.length / commentsPerPage);

  if (loading)
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    );

  return (
    <div className="container my-4">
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

      <div className="d-flex justify-content-between align-items-center">
        <h4 className="text-success fw-bold">DANH SÁCH BÌNH LUẬN</h4>
        <div className="filter-controls mb-3">
          <input
            type="text"
            className="form-control"
            placeholder="Tìm kiếm bình luận..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: "300px" }}
          />
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-success">
            <tr className="text-center">
              <th>ID</th>
              <th>Ngày</th>
              <th>Nội dung bình luận</th>
              <th>Người bình luận</th>
              <th>Bài viết</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {currentComments.length > 0 ? (
              currentComments.map((comment) => (
                <React.Fragment key={comment.id}>
                  <tr className="text-center align-middle">
                    <td>{comment.id}</td>
                    <td>
                      {new Date(comment.createdAt).toLocaleString("vi-VN")}
                    </td>
                    <td>{comment.content}</td>
                    <td>{comment.user?.fullname || "N/A"}</td>
                    <td>{comment.post?.title || "N/A"}</td>
                    <td>
                      {comment.isActive ? (
                        <span className="badge bg-success">Đang hiển thị</span>
                      ) : (
                        <span className="badge bg-secondary">Đã ẩn</span>
                      )}
                      {comment.reasonForHiding && !comment.isDeleted && (
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "rgba(231,21,21,0.85)",
                            marginTop: "2px",
                          }}
                        >
                          Lý do: {comment.reasonForHiding}
                        </div>
                      )}
                    </td>
                    <td className="text-center">
                      <div className="d-flex align-items-center justify-content-start gap-2">
                      
                        <button
                          className="btn btn-sm btn-outline-primary"
                          title="Xem phản hồi"
                          onClick={() => fetchReplies(comment.id)}
                          data-bs-toggle="collapse"
                          data-bs-target={`#replies-${comment.id}`}
                        >
                          <i className="bi bi-chat-dots-fill"></i>
                        </button>

                     
                        {comment.isDeleted ? (
                          <button
                            className="btn btn-sm btn-outline-warning"
                            title="Khôi phục bình luận"
                            onClick={() => handleRestoreComment(comment.id)}
                          >
                            <i className="bi bi-arrow-counterclockwise"></i>
                          </button>
                        ) : (
                          <>
                        
                            <button
                              className="btn btn-sm btn-outline-danger"
                              title="Xóa bình luận"
                              onClick={() => handleDeleteComment(comment.id)}
                            >
                              <i className="bi bi-trash-fill"></i>
                            </button>

                           
                            <button
                              className={`btn btn-sm ${
                                comment.isActive
                                  ? "btn-outline-danger"
                                  : "btn-outline-success"
                              }`}
                              title={
                                comment.isActive
                                  ? "Ẩn bình luận"
                                  : "Hiển thị lại bình luận"
                              }
                              onClick={() => handleToggleComment(comment)}
                            >
                              <i
                                className={
                                  comment.isActive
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

                  <tr>
                    <td colSpan="7" className="p-0">
                      <div className="collapse" id={`replies-${comment.id}`}>
                        <div className="bg-light p-3 border-top">
                          {replies[comment.id]?.length > 0 ? (
                            replies[comment.id].map((reply) => (
                              <div
                                key={reply.id}
                                className={`mb-2 p-2 rounded ${
                                  reply.isDeleted ? "bg-light text-muted" : ""
                                }`}
                              >
                                <small
                                  className="text-muted d-block"
                                  style={{ fontSize: "12px" }}
                                >
                                  {new Date(reply.createdAt).toLocaleString(
                                    "vi-VN"
                                  )}
                                </small>

                                <p
                                  className="mb-1"
                                  style={{ fontSize: "14px" }}
                                >
                                  <strong
                                    style={{
                                      color: reply.isDeleted ? "#888" : "#333",
                                    }}
                                  >
                                    {reply.user?.fullname ||
                                      "Người dùng ẩn danh"}
                                  </strong>
                                  :{" "}
                                  {reply.isDeleted ? (
                                    <i>
                                      (Phản hồi đã bị xóa bởi{" "}
                                      {reply.deletedBy || "người dùng"})
                                    </i>
                                  ) : (
                                    reply.content
                                  )}
                              
                                  {reply.isDeleted ? (
                                    JSON.parse(localStorage.getItem("user"))
                                      ?.role === "admin" && (
                                      <button
                                        className="btn btn-sm btn-outline-warning ms-2"
                                        title="Khôi phục phản hồi"
                                        onClick={() =>
                                          handleRestoreReply(
                                            reply.id,
                                            comment.id
                                          )
                                        }
                                      >
                                        <i className="bi bi-arrow-counterclockwise"></i>
                                      </button>
                                    )
                                  ) : (
                                    <button
                                      className="btn btn-sm btn-outline-danger ms-2"
                                      title="Xóa phản hồi"
                                      onClick={() =>
                                        handleDeleteReply(reply.id, comment.id)
                                      }
                                    >
                                      <i className="bi bi-trash-fill"></i>
                                    </button>
                                  )}
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="text-muted fst-italic">
                              {replies[comment.id]
                                ? "Không có phản hồi nào."
                                : "Nhấn để tải phản hồi..."}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="text-center text-muted py-3">
                  Không có bình luận nào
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
      <Modal show={showForm} onHide={resetForm} centered>
        <Modal.Header closeButton>
          <Modal.Title>Nhập lý do ẩn bình luận</Modal.Title>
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
          <div className="mb-3">
            <label className="form-label">Lý do ẩn bình luận</label>
            <input
              type="text"
              className="form-control"
              value={reasonForHiding}
              onChange={(e) => setReasonForHiding(e.target.value)}
              placeholder="Nhập lý do"
            />
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn btn-secondary" onClick={resetForm}>
            Hủy
          </button>
          <button
            className="btn btn-success"
            disabled={!reasonForHiding.trim()}
            onClick={confirmToggleComment}
          >
            Xác nhận
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default CommentPage;
