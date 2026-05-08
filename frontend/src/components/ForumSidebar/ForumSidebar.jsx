import React from "react";
import { useNavigate } from "react-router-dom";

function ForumSidebar({
  subTopics = [],
  onCreateTopic,
  onEditSubTopic,
  onDeleteSubTopic,
  userRole,
  isDetailPage = false,
}) {
  const [openSubDropdownId, setOpenSubDropdownId] = React.useState(null);
  const navigate = useNavigate();

  return (
    <aside
      className={`col-md-3 col-lg-2 bg-white border-${
        isDetailPage ? "start" : "end"
      } p-3 d-flex flex-column`}
      style={{ flexShrink: 0 }}
    >
      <h5 className="fw-bold mb-3">Danh mục</h5>
      <ul className="list-group">
        {isDetailPage ? (
          <>
            <li
              className="list-group-item d-flex justify-content-between align-items-center active"
              style={{ backgroundColor: "#198754", color: "white" }}
            >
              <span>
                <i className="fa-solid fa-book-open me-2"></i> Tiểu mục
              </span>
            </li>

            {subTopics.length > 0 ? (
              subTopics.map((sub) => (
                <li
                  key={sub.id}
                  className="list-group-item d-flex justify-content-between align-items-center ps-4"
                >
                  <span className="flex-grow-1 text-truncate">
                    {sub.title}
                    {sub.total_posts !== undefined && (
                      <small className="text-muted ms-2">
                        ({sub.total_posts} bài viết)
                      </small>
                    )}
                  </span>

                  <div className="dropdown">
                    <button
                      className="btn btn-sm btn-light rounded-pill p-0 d-flex align-items-center justify-content-center"
                      type="button"
                      id={`dropdownMenuButton-sub-${sub.id}`}
                      data-bs-toggle="dropdown"
                      aria-expanded={openSubDropdownId === sub.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenSubDropdownId(
                          openSubDropdownId === sub.id ? null : sub.id
                        );
                      }}
                      style={{ width: "28px", height: "28px" }}
                    >
                      <i className="fa-solid fa-ellipsis-v fa-xs"></i>
                    </button>

                    <ul
                      className={`dropdown-menu dropdown-menu-end ${
                        openSubDropdownId === sub.id ? "show" : ""
                      }`}
                      aria-labelledby={`dropdownMenuButton-sub-${sub.id}`}
                    >
                      <li>
                        <button
                          className="dropdown-item d-flex align-items-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditSubTopic(sub);
                            setOpenSubDropdownId(null);
                          }}
                        >
                          <i className="fa-solid fa-pen fa-sm me-2"></i> Sửa
                        </button>
                      </li>
                      <li>
                        <button
                          className="dropdown-item text-danger d-flex align-items-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSubTopic(sub.id);
                            setOpenSubDropdownId(null);
                          }}
                        >
                          <i className="fa-solid fa-trash fa-sm me-2"></i> Xóa
                        </button>
                      </li>
                    </ul>
                  </div>
                </li>
              ))
            ) : (
              <li className="list-group-item text-center text-muted">
                Không có tiểu mục nào
              </li>
            )}

            {userRole === "mentor" && (
              <li
                className="list-group-item"
                style={{ backgroundColor: "#198754", color: "white" }}
              >
                <span
                  onClick={() => navigate("/post-pending")}
                  style={{ cursor: "pointer" }}
                >
                  <i className="fa-solid fa-hourglass-half me-1"></i> Xem bài
                  chờ duyệt
                </span>
              </li>
            )}
          </>
        ) : (
          <>
            <li
              className="list-group-item"
              style={{ backgroundColor: "#198754", color: "white" }}
            >
              <i className="fa-solid fa-book-open me-2"></i> Chủ đề
            </li>
            <li className="list-group-item">
              <i className="fa-solid fa-bullhorn me-2"></i> Thông báo
            </li>
          </>
        )}
      </ul>

      <div className="mt-4">
        {isDetailPage ? (
          userRole === "mentor" && (
            <button className="btn btn-success w-100" onClick={onCreateTopic}>
              <i className="bi bi-plus-lg me-1"></i>
              Tạo tiểu mục mới
            </button>
          )
        ) : (
          <button className="btn btn-success w-100" onClick={onCreateTopic}>
            <i className="bi bi-plus-lg me-1"></i>
            Tạo chủ đề mới
          </button>
        )}
      </div>
    </aside>
  );
}

export default ForumSidebar;
