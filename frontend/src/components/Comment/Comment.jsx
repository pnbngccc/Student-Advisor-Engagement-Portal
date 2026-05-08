import { useState, useEffect } from "react";
import axios from "axios";
import "./ForumDetailPage.css";

export default function Comments({ postId, comments, setComments }) {
  const [newComment, setNewComment] = useState("");
  const [replies, setReplies] = useState({});
  const [replyText, setReplyText] = useState({});
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editedContent, setEditedContent] = useState("");
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [editedReplyContent, setEditedReplyContent] = useState("");
  const [totalComments, setTotalComments] = useState(0);

  const currentUser = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchReplies = async () => {
      try {
        const res = await axios.get("http://localhost:8080/api/replies", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const grouped = {};
        res.data.data.forEach((r) => {
          if (!grouped[r.commentId]) grouped[r.commentId] = [];
          grouped[r.commentId].push(r);
        });
        setReplies(grouped);
      } catch (err) {
        console.error("Lỗi khi lấy danh sách reply:", err);
      }
    };
    fetchReplies();
  }, []);

  useEffect(() => {
    const fetchCommentCount = async () => {
      try {
        const res = await axios.get(
          `http://localhost:8080/api/comment/count?postId=${postId}`
        );
        setTotalComments(res.data.success ? res.data.total : 0);
      } catch (err) {
        console.error("Lỗi khi lấy tổng số bình luận:", err);
        setTotalComments(0);
      }
    };
    fetchCommentCount();
  }, [postId, comments, replies]);

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    if (!token) return alert("Bạn cần đăng nhập để bình luận.");

    try {
      const res = await axios.post(
        "http://localhost:8080/api/comment",
        { content: newComment, postId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComments((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), res.data.data],
      }));
      setNewComment("");
    } catch (err) {
      console.error("Lỗi khi thêm bình luận:", err);
    }
  };

  const handleEditClick = (comment) => {
    setEditingCommentId(comment.id);
    setEditedContent(comment.content);
  };

  const handleSaveEdit = async (id) => {
    try {
      await axios.put(
        `http://localhost:8080/api/comment/${id}`,
        { content: editedContent },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComments((prev) => ({
        ...prev,
        [postId]: prev[postId].map((c) =>
          c.id === id ? { ...c, content: editedContent } : c
        ),
      }));
      setEditingCommentId(null);
      setEditedContent("");
    } catch (err) {
      console.error("Lỗi khi cập nhật bình luận:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa bình luận này không?")) return;
    try {
      await axios.delete(`http://localhost:8080/api/comment/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setComments((prev) => ({
        ...prev,
        [postId]: prev[postId].filter((c) => c.id !== id),
      }));
    } catch (err) {
      console.error("Lỗi khi xóa bình luận:", err);
    }
  };

  const handleAddReply = async (commentId) => {
    const content = replyText[commentId];
    if (!content?.trim()) return;
    if (!token) return alert("Bạn cần đăng nhập để trả lời.");

    try {
      const res = await axios.post(
        "http://localhost:8080/api/replies",
        { commentId, content },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setReplies((prev) => ({
        ...prev,
        [commentId]: [...(prev[commentId] || []), res.data.data],
      }));

      setReplyText((prev) => ({ ...prev, [commentId]: "" }));
    } catch (err) {
      console.error("Lỗi khi thêm reply:", err);
    }
  };

  const handleDeleteReply = async (id, commentId) => {
    if (!window.confirm("Bạn có chắc muốn xóa trả lời này không?")) return;
    try {
      await axios.delete(`http://localhost:8080/api/replies/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReplies((prev) => ({
        ...prev,
        [commentId]: prev[commentId].filter((r) => r.id !== id),
      }));
    } catch (err) {
      console.error("Lỗi khi xóa reply:", err);
    }
  };

  const handleEditReply = (replyId, commentId) => {
    const replyToEdit = replies[commentId]?.find((r) => r.id === replyId);
    if (replyToEdit) {
      setEditingReplyId(replyId);
      setEditedReplyContent(replyToEdit.content);
    }
  };

  const handleSaveEditReply = async (replyId, commentId) => {
    if (!editedReplyContent.trim()) return;
    try {
      await axios.put(
        `http://localhost:8080/api/replies/${replyId}`,
        { content: editedReplyContent },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setReplies((prev) => ({
        ...prev,
        [commentId]: prev[commentId].map((r) =>
          r.id === replyId ? { ...r, content: editedReplyContent } : r
        ),
      }));

      setEditingReplyId(null);
      setEditedReplyContent("");
    } catch (err) {
      console.error("Lỗi khi sửa reply:", err);
    }
  };

  const commentsToRender = comments[postId] || [];

  return (
    <div>
      <h6 className="fw-bold mt-4 mb-2">
        <i className="fa-regular fa-comments me-2 text-success"></i> Bình luận (
        {totalComments})
      </h6>

      <div className="comment-list-wrapper border-0 shadow-sm rounded-4 mb-3">
        <ul className="list-group list-group-flush">
          {commentsToRender.map((c) => (
            <li
              key={c.id}
              className="list-group-item border-0 border-bottom px-3 py-3"
            >
              <div className="d-flex align-items-start">
                <img
                  src={
                    c.user?.avatar ||
                    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSiuPA-6FxBP6qL8xYtvJ88b-bvMXSYFhFxgQ&s"
                  }
                  alt={c.user?.fullname || "User"}
                  className="rounded-circle me-3 shadow-sm"
                  width="48"
                  height="48"
                />
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold">
                      {c.user?.fullname || "Ẩn danh"}
                    </span>
                    <small className="text-muted">
                      {new Date(c.createdAt).toLocaleString()}
                    </small>
                  </div>

                  {c.isActive ? (
                    editingCommentId === c.id ? (
                      <div>
                        <textarea
                          className="form-control rounded-3 mb-2"
                          rows="2"
                          value={editedContent}
                          onChange={(e) => setEditedContent(e.target.value)}
                        ></textarea>
                        <button
                          className="btn btn-success btn-sm me-2"
                          onClick={() => handleSaveEdit(c.id)}
                        >
                          Lưu
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingCommentId(null)}
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <p className="mb-0">{c.content}</p>
                    )
                  ) : (
                    <p className="mb-0 fst-italic text-muted">
                      Bình luận đã bị ẩn
                    </p>
                  )}

                  {c.isActive && (
                    <div className="mt-2">
                      {(replies[c.id] || []).map((r) => (
                        <div
                          key={r.id}
                          className="d-flex align-items-start mb-2 border-start ps-3"
                        >
                          <img
                            src={
                              r.user?.avatar ||
                              "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSiuPA-6FxBP6qL8xYtvJ88b-bvMXSYFhFxgQ&s"
                            }
                            alt={r.user?.fullname || "User"}
                            className="rounded-circle me-2"
                            width="36"
                            height="36"
                          />
                          <div className="flex-grow-1">
                            <div className="d-flex justify-content-between">
                              <small className="fw-semibold">
                                {r.user?.fullname || "Ẩn danh"}
                              </small>
                              <small className="text-muted">
                                {new Date(r.createdAt).toLocaleString()}
                              </small>
                            </div>
                            {editingReplyId === r.id ? (
                              <div>
                                <textarea
                                  className="form-control rounded-3 mb-2"
                                  rows="2"
                                  value={editedReplyContent}
                                  onChange={(e) =>
                                    setEditedReplyContent(e.target.value)
                                  }
                                ></textarea>
                                <button
                                  className="btn btn-success btn-sm me-2"
                                  onClick={() =>
                                    handleSaveEditReply(r.id, c.id)
                                  }
                                >
                                  Lưu
                                </button>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setEditingReplyId(null);
                                    setEditedReplyContent("");
                                  }}
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <div>{r.content}</div>
                            )}
                          </div>

                          {currentUser && r.userId === currentUser.id && (
                            <div className="dropdown ms-2">
                              <button
                                className="btn btn-sm btn-light rounded-circle"
                                data-bs-toggle="dropdown"
                              >
                                <i className="fa-solid fa-ellipsis-vertical"></i>
                              </button>
                              <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                                <li>
                                  <button
                                    className="dropdown-item"
                                    onClick={() => handleEditReply(r.id, c.id)}
                                  >
                                    Sửa
                                  </button>
                                </li>
                                <li>
                                  <button
                                    className="dropdown-item text-danger"
                                    onClick={() =>
                                      handleDeleteReply(r.id, c.id)
                                    }
                                  >
                                    Xóa
                                  </button>
                                </li>
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}

                      <div className="mt-2 d-flex align-items-start">
                        <textarea
                          className="form-control rounded-3 me-2"
                          rows="1"
                          placeholder="Trả lời bình luận..."
                          value={replyText[c.id] || ""}
                          onChange={(e) =>
                            setReplyText((prev) => ({
                              ...prev,
                              [c.id]: e.target.value,
                            }))
                          }
                          style={{ flex: 1 }}
                        ></textarea>
                        <button
                          className="btn btn-outline-success"
                          onClick={() => handleAddReply(c.id)}
                        >
                          Gửi
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {currentUser && c.userId === currentUser.id && (
                  <div className="dropdown ms-2">
                    <button
                      className="btn btn-sm btn-light rounded-circle"
                      type="button"
                      data-bs-toggle="dropdown"
                    >
                      <i className="fa-solid fa-ellipsis-vertical"></i>
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                      <li>
                        <button
                          className="dropdown-item"
                          onClick={() => handleEditClick(c)}
                        >
                          Sửa
                        </button>
                      </li>
                      <li>
                        <button
                          className="dropdown-item text-danger"
                          onClick={() => handleDelete(c.id)}
                        >
                          Xóa
                        </button>
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="card shadow-sm border-0 rounded-4">
        <div className="card-body">
          <h6 className="fw-bold mb-3">Viết bình luận</h6>
          <textarea
            className="form-control mb-3 rounded-3"
            rows="3"
            placeholder="Nhập bình luận của bạn..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          ></textarea>
          <button
            className="btn btn-success rounded-pill px-4"
            onClick={handleAddComment}
          >
            <i className="fa-solid fa-paper-plane me-2"></i> Gửi bình luận
          </button>
        </div>
      </div>
    </div>
  );
}
