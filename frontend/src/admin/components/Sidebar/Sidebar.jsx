import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Sidebar.css";

const Sidebar = () => {
  const [openDocument, setOpenDocument] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); 
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    if (isSidebarOpen) {
      setIsSidebarOpen(false);
      document.body.classList.remove("sidebar-mobile-open");
    }
    document.body.classList.remove("sidebar-mobile-open");
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth); 

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (windowWidth < 992) {
      if (isSidebarOpen) {
        document.body.classList.add("sidebar-mobile-open");
      } else {
        document.body.classList.remove("sidebar-mobile-open");
      }
    } else {
      document.body.classList.remove("sidebar-mobile-open");
    }
  }, [isSidebarOpen, windowWidth]); 
  return (
    <>
     
      {!isSidebarOpen && windowWidth < 992 && (
        <button
          className="btn btn-success d-lg-none position-fixed top-0 start-0 m-3"
          onClick={() => setIsSidebarOpen(true)}
          style={{ zIndex: 1050 }}
        >
          <i className="bi bi-list"></i>
        </button>
      )}
      

      {isSidebarOpen && windowWidth < 992 && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      <div
        className={`sidebar text-white ${
          isSidebarOpen && window.innerWidth < 992 ? "open" : ""
        }`}
      >
        <div className="brand d-flex align-items-center p-3 border-bottom">
          <i className="fa-solid fa-user-tie me-2"></i>
          <span>Advisr Admin</span>
        </div>
        <nav className="nav flex-column mt-2">
          <Link
            className={`nav-link ${isActive("/admin") ? "active" : ""}`}
            to="/admin"
          >
            <i className="fa-solid fa-chart-line me-2"></i>
            Tổng quan
          </Link>

          <Link
            className={`nav-link ${isActive("/student") ? "active" : ""}`}
            to="/student"
          >
            <i className="fa-solid fa-users me-2"></i>
            Quản lý sinh viên
          </Link>
          <Link
            className={`nav-link ${isActive("/mentor") ? "active" : ""}`}
            to="/mentor"
          >
            <i className="fa-solid fa-user-graduate me-2"></i>
            Quản lý cố vấn
          </Link>

       
          <div>
            <Link
              to="#"
              className={`nav-link d-flex align-items-center justify-content-between ${
                ["/topic", "/post", "/subtopic"].includes(location.pathname)
                  ? "active"
                  : ""
              }`}
              onClick={(e) => {
                e.preventDefault(); 
                setOpenDocument(!openDocument); 
              }}
            >
              <span>
                <i className="fa-solid fa-folder-open me-2"></i>
                Quản lý tài liệu
              </span>
              <i
                className={`fa-solid ${
                  openDocument ? "fa-chevron-up" : "fa-chevron-down"
                }`}
              ></i>
            </Link>

            {openDocument && (
              <div className="submenu ps-4">
                <Link
                  className={`nav-link ${isActive("/topic") ? "active" : ""}`}
                  to="/topic"
                >
                  <i className="fa-solid fa-bookmark me-2"></i>
                  Chủ đề
                </Link>
                <Link
                  className={`nav-link ${
                    isActive("/subtopic") ? "active" : ""
                  }`}
                  to="/subtopic"
                >
                  <i className="fa-solid fa-tag me-2"></i>
                  Tiểu mục
                </Link>
                <Link
                  className={`nav-link ${isActive("/post") ? "active" : ""}`}
                  to="/post"
                >
                  <i className="fa-regular fa-file-lines me-2"></i>
                  Bài viết
                </Link>
              </div>
            )}
          </div>
          <Link
            className={`nav-link ${
              isActive("/comment-management") ? "active" : ""
            }`}
            to="/comment-management"
          >
            <i className="fa-solid fa-comments me-2"></i>
            Quản lý bình luận
          </Link>
          <Link
            className={`nav-link ${isActive("/auditlogs") ? "active" : ""}`}
            to="/auditlogs"
          >
            <i className="bi bi-clock-history me-2"></i>
            Nhật ký
          </Link>
        </nav>  
      </div>
    </>
  );
};

export default Sidebar;
