import { useEffect, useState, useContext } from "react";
import axios from "axios";
import { UserContext } from "../../../utils/Context";
import "./Topbar.css";
import { socket } from "../../../utils/socket";

const Topbar = () => {
  const { currentUser } = useContext(UserContext);
  const [notifications, setNotifications] = useState([]);
  const [openDropdown, setOpenDropdown] = useState(false);
  const isLoggedIn = !!currentUser;

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
       
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:8080/api/notifications", {
          headers: { Authorization: `Bearer ${token}` },
        });

       
        const filtered = res.data.data?.filter(
          (noti) => noti.type === "approval"
        );

        setNotifications(filtered || []);
      } catch (error) {
        console.error("Lỗi khi tải thông báo:", error);
      }
    };

    if (isLoggedIn) fetchNotifications();
  }, [isLoggedIn]);

 
  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) return;

    socket.emit("joinUser", currentUser.id);


    socket.on("newNotification", (newNoti) => {
      console.log("Admin nhận thông báo mới:", newNoti);

      if (newNoti.type === "approval") {
        setNotifications((prev) => [newNoti, ...prev]);
      }
    });

   
    return () => {
      socket.off("newNotification");
    };
  }, [isLoggedIn, currentUser]);

  const handleMarkAsRead = async (id) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:8080/api/notifications/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error("Không thể đánh dấu đã đọc:", err);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        "http://localhost:8080/api/auth/logout",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      localStorage.removeItem("user");
      window.location.href = "/signin";
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Đăng xuất thất bại!");
    }
  };

  return (
    <div className="topbar topbar-fixed d-flex justify-content-between align-items-center px-3 shadow-sm">
      <div></div>

      <div className="d-flex align-items-center gap-3">
        <div className="dropdown position-relative">
          <button
            className="btn position-relative"
            onClick={() => setOpenDropdown(!openDropdown)}
          >
            <i className="fa-solid fa-bell fa-lg"></i>
            {unreadCount > 0 && (
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                {unreadCount}
              </span>
            )}
          </button>

          {openDropdown && (
            <div
              className="dropdown-menu dropdown-menu-end show mt-2 shadow notification-dropdown"
              style={{ right: "0px", width: "280px" }}
            >
              {notifications.length === 0 ? (
                <div className="dropdown-item text-muted">
                  Không có thông báo mới
                </div>
              ) : (
                notifications.map((n, idx) => (
                  <div
                    key={idx}
                    className={`dropdown-item text-wrap ${
                      n.is_read ? "" : "notification-unread"
                    }`}
                    onClick={() => handleMarkAsRead(n.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <div>
                      <small className="text-muted">
                        {new Date(n.createdAt).toLocaleString("vi-VN")}
                      </small>
                      <br />
                      {n.messages}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {isLoggedIn && (
          <div className="dropdown d-flex align-items-center">
            <img
              src={
                currentUser?.avatar ||
                "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
              }
              className="rounded-circle dropdown-toggle"
              role="button"
              id="userMenu"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              width="36"
              height="36"
              alt={currentUser?.fullname || "User"}
              style={{ cursor: "pointer", objectFit: "cover" }}
            />

            <ul
              className="dropdown-menu dropdown-menu-end"
              aria-labelledby="userMenu"
            >
              <li>
                <button
                  className="dropdown-item text-danger"
                  onClick={handleLogout}
                >
                  Đăng xuất
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default Topbar;
