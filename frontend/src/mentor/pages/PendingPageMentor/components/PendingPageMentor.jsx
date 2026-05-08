import React, { useEffect, useState } from "react";
import axios from "axios";
import { Modal } from "react-bootstrap";
import Pagination from "../../../../components/Pagination/Pagination";

const PendingSubTopicPage = () => {
  const [pendingList, setPendingList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const token = localStorage.getItem("token");

  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    const fetchPending = async () => {
      try {
        const res = await axios.get(
          "http://localhost:8080/api/subtopic/pending",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setPendingList(res.data.data);
      } catch (err) {
        console.error("Lỗi khi tải bài chờ duyệt:", err);
      }
    };
    fetchPending();
  }, [token]);

  
  const totalPages = Math.ceil(pendingList.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = pendingList.slice(indexOfFirstItem, indexOfLastItem);

  const openEditModal = (item) => {
    setEditItem(item);
    setNewTitle(item.title);
    setShowModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setErrorMessage("Tiêu đề không được để trống");
      return;
    }
    setSubmitting(true);
    try {
      const res = await axios.put(
        `http://localhost:8080/api/subtopic/${editItem.id}`,
        { title: newTitle },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPendingList((prev) =>
        prev.map((item) =>
          item.id === editItem.id ? { ...item, title: res.data.title } : item
        )
      );
      setShowModal(false);
      setErrorMessage("");
    } catch (err) {
      console.error("Lỗi khi cập nhật SubTopic:", err);
      setErrorMessage("Cập nhật thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa bài viết này?")) return;
    try {
      await axios.delete(`http://localhost:8080/api/subtopic/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPendingList((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Lỗi khi xóa SubTopic:", err);
      alert("Xóa thất bại!");
    }
  };

  return (
    <>
      
      <div className="container py-4 min-vh-100">
        <h3 className="text-success fw-bold mb-4 border-bottom pb-2">
          Bài viết đang chờ duyệt
        </h3>

        {pendingList.length === 0 ? (
          <div className="alert alert-success text-center" role="alert">
            <i className="bi bi-info-circle me-2"></i>Hiện chưa có bài viết nào
            của bạn đang chờ duyệt.
          </div>
        ) : (
          <>
            <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
              {currentItems.map((item) => (
                <div className="col" key={item.id}>
                  <div className="card h-100 shadow-sm border-0">
                    <div className="card-body d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <h5 className="card-title text-dark fw-bold mb-0">
                          {item.title}
                        </h5>
                        {item.createdAt && (
                          <p className="card-text text-muted mb-0">
                            Ngày tạo:{" "}
                            {new Date(item.createdAt).toLocaleDateString(
                              "vi-VN",
                              {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              }
                            )}
                          </p>
                        )}
                      </div>

                      <h6 className="card-subtitle mb-2 text-muted">
                        Thuộc chủ đề: {item.topic?.title || "Không rõ"}
                      </h6>

                      <p className="card-text text-warning">
                        <i className="bi bi-hourglass-split me-1"></i>Trạng
                        thái: Đang chờ duyệt
                      </p>

                      <div className="mt-auto d-flex justify-content-end gap-2">
                        <button
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => openEditModal(item)}
                        >
                          <i className="bi bi-pencil me-1"></i>Chỉnh sửa
                        </button>
                        <button
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleDelete(item.id)}
                        >
                          <i className="bi bi-trash me-1"></i>Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

        
            <div className="d-flex justify-content-center mt-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => setCurrentPage(page)}
              />
            </div>
          </>
        )}

        
        <Modal show={showModal} onHide={() => setShowModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Chỉnh sửa SubTopic</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {errorMessage && (
              <div className="alert alert-danger">{errorMessage}</div>
            )}
            <form onSubmit={handleEditSubmit}>
              <div className="mb-3">
                <label className="form-label">Tiêu đề mới</label>
                <input
                  type="text"
                  className="form-control"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>
              <div className="d-flex justify-content-end">
                <button
                  type="button"
                  className="btn btn-secondary me-2"
                  onClick={() => setShowModal(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={submitting}
                >
                  {submitting ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </div>
    </>
  );
};

export default PendingSubTopicPage;
