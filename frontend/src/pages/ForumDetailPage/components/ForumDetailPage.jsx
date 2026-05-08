import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import ForumSidebar from "../../../components/ForumSidebar/ForumSidebar";
import Comments from "../../../components/Comment/Comment";
import Hero from "../../../components/Hero/Hero";
import mentorHero from "../../../assets/image/mentor-hero.png";
import Pagination from "../../../components/Pagination/Pagination";

function ForumDetailPage() {
  const { id } = useParams();
  const [posts, setPosts] = useState([]);
  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  const [subTopics, setSubTopics] = useState([]);
  const [comments, setComments] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPost, setNewPost] = useState({
    title: "",
    content: "",
    subTopicId: "",
  });
  const [editingPostId, setEditingPostId] = useState(null);
  const [editPost, setEditPost] = useState({ title: "", content: "" });
  const [searchTerm, setSearchTerm] = useState("");

  const [showSubModal, setShowSubModal] = useState(false);
  const [newSubTopic, setNewSubTopic] = useState({ title: "", topicId: id });
  const [editingSubId, setEditingSubId] = useState(null);
  const [editSubTitle, setEditSubTitle] = useState("");

  const [openPostDropdownId, setOpenPostDropdownId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const subTopicsPerPage = 6;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");

        const resSub = await axios.get(
          `http://localhost:8080/api/subtopic/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        let subList = resSub.data.data;

        const counts = await Promise.all(
          subList.map(async (sub) => {
            try {
              const resCount = await axios.get(
                `http://localhost:8080/api/subtopic/${sub.id}/count`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );
              return { ...sub, total_posts: resCount.data.total_posts || 0 };
            } catch {
              return { ...sub, total_posts: 0 };
            }
          })
        );

        setSubTopics(counts);

        const resPosts = await axios.get("http://localhost:8080/api/post", {
          params: { topicId: id },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const filteredPosts = resPosts.data.data
          .filter((p) => p.subTopic?.topicId == id)
          .sort((a, b) => a.id - b.id);

        setPosts(filteredPosts);
        if (filteredPosts.length > 0)
          setTopic(
            filteredPosts[0].subTopic?.topic || { title: "Chủ đề #" + id }
          );

        const commentsData = {};
        await Promise.all(
          filteredPosts.map(async (post) => {
            const resCmt = await axios.get(
              "http://localhost:8080/api/comment",
              {
                params: { postId: post.id },
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );
            commentsData[post.id] = resCmt.data.data;
          })
        );
        setComments(commentsData);
      } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleAddPost = async () => {
    if (!newPost.title.trim() || !newPost.content.trim() || !newPost.subTopicId)
      return;
    const token = localStorage.getItem("token");
    if (!token) return alert("Bạn cần đăng nhập để đăng bài.");

    try {
      const res = await axios.post(
        "http://localhost:8080/api/post",
        { ...newPost },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const newPostData = res.data.data;
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const normalizedPost = {
        ...newPostData,
        subTopicId: Number(newPost.subTopicId),
        subTopic:
          subTopics.find((s) => s.id === Number(newPost.subTopicId)) || null,
        user: storedUser
          ? {
              fullname: storedUser.fullname,
              avatar: storedUser.avatar,
              role: storedUser.role,
            }
          : null,
      };

      setPosts((prev) => [...prev, normalizedPost]);

      setSubTopics((prev) =>
        prev.map((s) =>
          s.id === Number(newPost.subTopicId)
            ? { ...s, total_posts: (s.total_posts || 0) + 1 }
            : s
        )
      );

      setShowAddModal(false);
      setNewPost({ title: "", content: "", subTopicId: "" });
    } catch (err) {
      console.error("Lỗi khi thêm bài viết:", err);
      alert("Không thể thêm bài viết!");
    }
  };

  const handleEditPost = async (id) => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.put(
        `http://localhost:8080/api/post/${id}`,
        { title: editPost.title, content: editPost.content },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPosts((prev) => prev.map((p) => (p.id === id ? res.data.data : p)));
      setEditingPostId(null);
      setOpenPostDropdownId(null);
    } catch (err) {
      console.error("Lỗi khi sửa bài viết:", err);
    }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xoá bài viết này?")) return;
    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:8080/api/post/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setOpenPostDropdownId(null);
    } catch (err) {
      console.error("Lỗi khi xoá bài viết:", err);
    }
  };

  const handleAddSubTopic = async () => {
    if (!newSubTopic.title.trim()) return;
    const token = localStorage.getItem("token");
    if (!token) return alert("Bạn cần đăng nhập để tạo tiểu mục.");

    try {
      const res = await axios.post(
        "http://localhost:8080/api/subtopic",
        newSubTopic,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const addedSub = res.data;

      if (!addedSub.approved && addedSub.status !== "approved") {
        alert("Tiểu mục của bạn đang được phê duyệt!");
      } else {
        const countRes = await axios.get(
          `http://localhost:8080/api/subtopic/${addedSub.id}/count`
        );
        addedSub.total_posts = countRes.data.total_posts || 0;
        setSubTopics((prev) => [...prev, addedSub]);
      }

      setNewSubTopic({ title: "", topicId: id });
      setShowSubModal(false);
    } catch (error) {
      console.error("Lỗi khi tạo tiểu mục:", error);
      alert("Không thể tạo tiểu mục.");
    }
  };

  const openEditSubTopicModal = (sub) => {
    setEditingSubId(sub.id);
    setEditSubTitle(sub.title);
    setShowSubModal(true);
  };

  const handleEditSubTopic = async () => {
    if (!editSubTitle.trim() || !editingSubId) return;
    const token = localStorage.getItem("token");
    if (!token) return alert("Bạn cần đăng nhập để sửa tiểu mục.");

    try {
      const res = await axios.put(
        `http://localhost:8080/api/subtopic/${editingSubId}`,
        { title: editSubTitle },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubTopics((prev) =>
        prev.map((s) => (s.id === editingSubId ? res.data : s))
      );
      setEditingSubId(null);
      setEditSubTitle("");
      setShowSubModal(false);
    } catch (error) {
      console.error("Lỗi khi sửa tiểu mục:", error);
    }
  };

  const handleDeleteSubTopic = async (subId) => {
    if (!window.confirm("Bạn có chắc muốn xóa tiểu mục này không?")) return;
    const token = localStorage.getItem("token");
    if (!token) return alert("Bạn cần đăng nhập để xóa tiểu mục.");

    try {
      await axios.delete(`http://localhost:8080/api/subtopic/${subId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSubTopics((prev) => prev.filter((s) => s.id !== subId));
    } catch (error) {
      console.error("Lỗi khi xóa tiểu mục:", error);
    }
  };

  if (loading) return <div>Đang tải dữ liệu...</div>;
  const storedUser = JSON.parse(localStorage.getItem("user"));
  const indexOfLastSub = currentPage * subTopicsPerPage;
  const indexOfFirstSub = indexOfLastSub - subTopicsPerPage;
  const currentSubTopics = subTopics.slice(indexOfFirstSub, indexOfLastSub);
  const totalSubPages = Math.ceil(subTopics.length / subTopicsPerPage);

  return (
    <>
      <Hero
        title="Cộng đồng thảo luận học thuật"
        subtitle="Tham gia trao đổi, đặt câu hỏi và nhận hỗ trợ từ cố vấn cùng các sinh viên khác."
        background={mentorHero}
      />

      <div className="container-fluid bg-light min-vh-100">
        <div className="row">
          <ForumSidebar
            subTopics={subTopics}
            onCreateTopic={() => {
              setEditingSubId(null);
              setNewSubTopic({ title: "", topicId: id });
              setShowSubModal(true);
            }}
            onEditSubTopic={openEditSubTopicModal}
            onDeleteSubTopic={handleDeleteSubTopic}
            topicId={id}
            isDetailPage={true}
            userRole={storedUser?.role}
          />

          {showSubModal && (
            <div
              className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
              style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1050 }}
              onClick={() => setShowSubModal(false)}
            >
              <div
                className="bg-white p-4 rounded-4 shadow-lg"
                style={{ width: "400px" }}
                onClick={(e) => e.stopPropagation()}
              >
                <h5 className="fw-bold mb-3 text-success">
                  {editingSubId ? "Sửa tiểu mục" : "Tạo tiểu mục mới"}
                </h5>
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="Nhập tiêu đề tiểu mục..."
                  value={editingSubId ? editSubTitle : newSubTopic.title}
                  onChange={(e) => {
                    if (editingSubId) {
                      setEditSubTitle(e.target.value);
                    } else {
                      setNewSubTopic({ ...newSubTopic, title: e.target.value });
                    }
                  }}
                />
                <div className="d-flex justify-content-end gap-2">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowSubModal(false)}
                  >
                    Hủy
                  </button>
                  <button
                    className="btn btn-success"
                    onClick={
                      editingSubId ? handleEditSubTopic : handleAddSubTopic
                    }
                  >
                    <i className="fa-solid fa-check me-2"></i>{" "}
                    {editingSubId ? "Lưu" : "Tạo"}
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="col-md-9 col-lg-10 p-4">
            <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap">
              <h3 className="fw-bold mb-0">{topic?.title}</h3>

              <div className="filter-controls mb-3">
                <div style={{ minWidth: "200px", maxWidth: "300px" }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Tìm kiếm bài viết..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button
                  className="btn btn-success d-flex align-items-center"
                  onClick={() => setShowAddModal(true)}
                >
                  <i className="bi bi-plus-lg me-1"></i> Thêm bài viết
                </button>
              </div>
            </div>

            {showAddModal && (
              <div
                className="modal fade show"
                style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
                onClick={() => setShowAddModal(false)}
              >
                <div
                  className="modal-dialog modal-lg modal-dialog-centered"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="modal-content border-0 rounded-4 shadow-lg">
                    <div className="modal-header bg-success text-white">
                      <h5 className="modal-title fw-bold">Tạo bài viết mới</h5>
                      <button
                        type="button"
                        className="btn-close btn-close-white"
                        onClick={() => setShowAddModal(false)}
                      ></button>
                    </div>
                    <div className="modal-body">
                      <select
                        className="form-select mb-3"
                        value={newPost.subTopicId}
                        onChange={(e) =>
                          setNewPost({ ...newPost, subTopicId: e.target.value })
                        }
                      >
                        <option value="">-- Chọn tiểu mục --</option>
                        {subTopics.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.title}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        className="form-control mb-3"
                        placeholder="Tiêu đề bài viết"
                        value={newPost.title}
                        onChange={(e) =>
                          setNewPost({ ...newPost, title: e.target.value })
                        }
                      />
                      <textarea
                        className="form-control mb-3"
                        rows="4"
                        placeholder="Nội dung bài viết..."
                        value={newPost.content}
                        onChange={(e) =>
                          setNewPost({ ...newPost, content: e.target.value })
                        }
                      ></textarea>
                    </div>
                    <div className="modal-footer">
                      <button
                        type="button"
                        className="btn btn-secondary rounded-pill"
                        onClick={() => setShowAddModal(false)}
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        className="btn btn-success rounded-pill"
                        onClick={handleAddPost}
                      >
                        <i className="fa-solid fa-paper-plane me-2"></i> Đăng
                        bài
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentSubTopics.length > 0 ? (
              <>
                <div className="accordion" id="forumAccordion">
                  {currentSubTopics.map((sub) => {
                    const filteredPosts = posts.filter(
                      (p) =>
                        p.subTopicId === sub.id &&
                        p.title.toLowerCase().includes(searchTerm.toLowerCase())
                    );

                    return (
                      <div
                        className="accordion-item border-0 rounded-4 shadow-sm mb-3"
                        key={sub.id}
                      >
                        <h2 className="accordion-header">
                          <button
                            className={`accordion-button fw-bold ${
                              open === sub.id ? "" : "collapsed"
                            }`}
                            type="button"
                            onClick={() =>
                              setOpen(open === sub.id ? null : sub.id)
                            }
                            style={{
                              backgroundColor: "#ffffffab",
                              borderRadius: "0.75rem",
                            }}
                          >
                            <h5 className="fw-bold text-muted mb-0">
                              {sub.title}
                            </h5>
                          </button>
                        </h2>

                        <div
                          className={`accordion-collapse collapse ${
                            open === sub.id ? "show" : ""
                          }`}
                        >
                          <div className="accordion-body">
                            {filteredPosts.length > 0 ? (
                              filteredPosts.map((post) => (
                                <div
                                  key={post.id}
                                  className="card shadow-sm border-0 rounded-4 mb-4"
                                >
                                  <div className="card-body position-relative">
                                    <p className="text-muted mb-1 small">
                                      <i className="fa-regular fa-user me-2"></i>
                                      Đăng bởi{" "}
                                      <strong>
                                        {post.user?.fullname || "Ẩn danh"}
                                      </strong>{" "}
                                      •{" "}
                                      {new Date(
                                        post.createdAt
                                      ).toLocaleString()}
                                    </p>

                                    {editingPostId === post.id ? (
                                      <>
                                        <input
                                          type="text"
                                          className="form-control mb-2"
                                          value={editPost.title}
                                          onChange={(e) =>
                                            setEditPost({
                                              ...editPost,
                                              title: e.target.value,
                                            })
                                          }
                                        />
                                        <textarea
                                          className="form-control mb-2"
                                          rows="3"
                                          value={editPost.content}
                                          onChange={(e) =>
                                            setEditPost({
                                              ...editPost,
                                              content: e.target.value,
                                            })
                                          }
                                        ></textarea>
                                        <div className="d-flex gap-2 mt-2">
                                          <button
                                            className="btn btn-success btn-sm rounded-pill d-flex align-items-center justify-content-center"
                                            onClick={() =>
                                              handleEditPost(post.id)
                                            }
                                            style={{
                                              width: "32px",
                                              height: "32px",
                                              padding: "0",
                                            }}
                                          >
                                            <i className="fa-solid fa-check fa-sm"></i>
                                          </button>
                                          <button
                                            className="btn btn-secondary btn-sm rounded-pill d-flex align-items-center justify-content-center"
                                            onClick={() =>
                                              setEditingPostId(null)
                                            }
                                            style={{
                                              width: "32px",
                                              height: "32px",
                                              padding: "0",
                                            }}
                                          >
                                            <i className="fa-solid fa-xmark fa-sm"></i>
                                          </button>
                                        </div>
                                      </>
                                    ) : (
                                      <>
                                        <h5 className="fw-bold">
                                          {post.title}
                                        </h5>
                                        <p className="mt-2 fs-6">
                                          {post.content}
                                        </p>

                                        {(() => {
                                          const storedUser = JSON.parse(
                                            localStorage.getItem("user")
                                          );
                                          const isOwner =
                                            storedUser &&
                                            storedUser.id === post.userId;
                                          if (!isOwner) return null;

                                          return (
                                            <div className="dropdown position-absolute top-0 end-0 me-3 mt-3">
                                              <button
                                                className="btn btn-sm btn-light rounded-pill p-0 d-flex align-items-center justify-content-center"
                                                type="button"
                                                id={`dropdownMenuButton-post-${post.id}`}
                                                data-bs-toggle="dropdown"
                                                aria-expanded={
                                                  openPostDropdownId === post.id
                                                }
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setOpenPostDropdownId(
                                                    openPostDropdownId ===
                                                      post.id
                                                      ? null
                                                      : post.id
                                                  );
                                                }}
                                                style={{
                                                  width: "28px",
                                                  height: "28px",
                                                }}
                                              >
                                                <i className="fa-solid fa-ellipsis-v fa-xs"></i>
                                              </button>
                                              <ul
                                                className={`dropdown-menu dropdown-menu-end ${
                                                  openPostDropdownId === post.id
                                                    ? "show"
                                                    : ""
                                                }`}
                                                aria-labelledby={`dropdownMenuButton-post-${post.id}`}
                                              >
                                                <li>
                                                  <button
                                                    className="dropdown-item d-flex align-items-center"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setEditingPostId(post.id);
                                                      setEditPost({
                                                        title: post.title,
                                                        content: post.content,
                                                      });
                                                      setOpenPostDropdownId(
                                                        null
                                                      );
                                                    }}
                                                  >
                                                    <i className="fa-solid fa-pen fa-sm me-2"></i>{" "}
                                                    Sửa
                                                  </button>
                                                </li>
                                                <li>
                                                  <button
                                                    className="dropdown-item text-danger d-flex align-items-center"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleDeletePost(post.id);
                                                      setOpenPostDropdownId(
                                                        null
                                                      );
                                                    }}
                                                  >
                                                    <i className="fa-solid fa-trash fa-sm me-2"></i>{" "}
                                                    Xóa
                                                  </button>
                                                </li>
                                              </ul>
                                            </div>
                                          );
                                        })()}
                                      </>
                                    )}

                                    <Comments
                                      postId={post.id}
                                      comments={comments}
                                      setComments={setComments}
                                    />
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-muted">
                                Không có bài viết nào.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalSubPages}
                  onPageChange={setCurrentPage}
                />
              </>
            ) : (
              <p className="text-muted">Không có tiểu mục nào.</p>
            )}
          </main>
        </div>
      </div>
    </>
  );
}

export default ForumDetailPage;
