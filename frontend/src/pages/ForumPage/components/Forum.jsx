import { useState, useEffect } from "react";
import axios from "axios";
import ForumSidebar from "../../../components/ForumSidebar/ForumSidebar";
import mentorHero from "../../../assets/image/mentor-hero.png";
import Hero from "../../../components/Hero/Hero";
import Pagination from "../../../components/Pagination/Pagination";

function ForumPage() {
  const [search, setSearch] = useState("");
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [sortOrder, setSortOrder] = useState("newest");
  const [newTopic, setNewTopic] = useState({
    title: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const topicsPerPage = 6;

  const fetchTopics = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Phiên đăng nhập hết hạn hoặc bạn chưa đăng nhập.");
        window.location.href = "/login";
        return;
      }
      const res = await axios.get("http://localhost:8080/api/topic", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.data.success && Array.isArray(res.data.data)) {
        const topicsData = res.data.data;

        const updatedTopics = await Promise.all(
          topicsData.map(async (topic) => {
            try {
              const countRes = await axios.get(
                `http://localhost:8080/api/topic/${topic.id}/count`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );
              return {
                ...topic,
                total_subTopic: countRes.data.total_subTopic || 0,
              };
            } catch (err) {
              console.error(
                `Error fetching subTopic count for topic ${topic.id}:`,
                err
              );
              return { ...topic, total_subTopic: 0 };
            }
          })
        );

        setTopics(updatedTopics);
      }
    } catch (err) {
      console.error("Error fetching topics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  // useEffect(() => {
  //   let isFetching = false;

  //   const interval = setInterval(async () => {
  //     if (isFetching) return;
  //     isFetching = true;

  //     try {
  //       const res = await axios.get("http://localhost:8080/api/topic");
  //       if (res.data.success && Array.isArray(res.data.data)) {
  //         const topicsData = res.data.data;

  //         const updatedTopics = await Promise.all(
  //           topicsData.map(async (topic) => {
  //             try {
  //               const countRes = await axios.get(
  //                 `http://localhost:8080/api/topic/${topic.id}/count`
  //               );
  //               return {
  //                 ...topic,
  //                 total_subTopic: countRes.data.total_subTopic || 0,
  //               };
  //             } catch (err) {
  //               console.error(
  //                 `Error fetching subTopic count for topic ${topic.id}:`,
  //                 err
  //               );
  //               return { ...topic, total_subTopic: 0 };
  //             }
  //           })
  //         );

  //         if (JSON.stringify(updatedTopics) !== JSON.stringify(topics)) {
  //           setTopics(updatedTopics);
  //         }
  //       }
  //     } catch (err) {
  //       console.error("Polling error:", err);
  //     } finally {
  //       isFetching = false;
  //     }
  //   }, 3000);

  //   return () => clearInterval(interval);
  // }, [topics]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewTopic({ ...newTopic, [name]: value });
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append("title", newTopic.title);

      const token = localStorage.getItem("token");
      const res = await axios.post(
        "http://localhost:8080/api/topic",
        { title: newTopic.title },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.success) {
        alert("Tạo chủ đề mới thành công!");
        setShowForm(false);
        setNewTopic({ title: "" });
        fetchTopics();
      }
    } catch (err) {
      console.error("Error creating topic:", err);
      alert("Không thể tạo chủ đề. Vui lòng thử lại!");
    }
  };

  const filteredTopics = topics.filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  const sortedTopics = [...filteredTopics].sort((a, b) => {
    const dateA = new Date(a.createdAt);
    const dateB = new Date(b.createdAt);
    return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
  });

  const totalPages = Math.ceil(sortedTopics.length / topicsPerPage);
  const indexOfLast = currentPage * topicsPerPage;
  const indexOfFirst = indexOfLast - topicsPerPage;
  const currentTopics = sortedTopics.slice(indexOfFirst, indexOfLast);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleViewTopic = async (topicId) => {
    try {
      await axios.put(`http://localhost:8080/api/topic/${topicId}`);
      window.location.href = `/forum-page/${topicId}`;
    } catch (error) {
      console.error("Error increasing view:", error);
      window.location.href = `/forum-page/${topicId}`;
    }
  };

  return (
    <>
      <Hero
        title="Cộng đồng thảo luận học thuật"
        subtitle="Khám phá các chủ đề, trao đổi ý tưởng và nhận hỗ trợ từ cố vấn cùng sinh viên khác."
        background={mentorHero}
      />

      <div className="container-fluid bg-light ">
        <div className="row">
          <ForumSidebar onCreateTopic={() => setShowForm(true)} />
          <main className="col-md-9 col-lg-10 p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h4 className="fw-bold m-0">Chủ đề thảo luận</h4>

              <div className="d-flex align-items-center gap-2 mb-3">
                <input
                  type="text"
                  className="form-control rounded-start-3 flex-grow-1"
                  placeholder="Tìm kiếm chủ đề..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  className="form-select w-auto"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                >
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p>Đang tải danh sách chủ đề...</p>
            ) : currentTopics.length > 0 ? (
              <>
                <div className="list-group">
                  {currentTopics.map((topic) => (
                    <a
                      key={topic.id}
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        handleViewTopic(topic.id);
                      }}
                      className="list-group-item list-group-item-action mb-2 rounded-3 shadow-sm border"
                    >
                      <div className="d-flex w-100 justify-content-between">
                        <h6 className="mb-1 fw-semibold">{topic.title}</h6>
                        <small className="text-muted">
                          {topic.createdAt
                            ? new Date(topic.createdAt).toLocaleDateString(
                                "vi-VN"
                              )
                            : ""}
                        </small>
                      </div>

                      <div className="d-flex align-items-center small text-secondary gap-3 flex-wrap">
                        <span>
                          <i className="fa-regular fa-eye me-1"></i>
                          {topic.view ?? 0} lượt xem
                        </span>
                        <span>
                          <i className="fa-solid fa-layer-group"></i>
                          {topic.total_subTopic ?? 0} mục con
                        </span>
                      </div>
                    </a>
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </>
            ) : (
              <p className="text-muted">Không có chủ đề nào.</p>
            )}
          </main>
        </div>

        {showForm && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.5)",
              zIndex: 1050,
            }}
          >
            <div
              className="bg-white p-4 rounded-4 shadow-lg"
              style={{
                width: "500px",
                maxWidth: "90%",
                zIndex: 1060,
              }}
            >
              <h5 className="fw-bold mb-3">Tạo chủ đề mới</h5>
              <form onSubmit={handleCreateTopic}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Tiêu đề</label>
                  <input
                    type="text"
                    name="title"
                    value={newTopic.title}
                    onChange={handleChange}
                    className="form-control"
                    required
                  />
                </div>

                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowForm(false)}
                  >
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-success">
                    Lưu
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default ForumPage;
