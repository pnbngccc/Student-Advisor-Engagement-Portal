import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import ProfilePage from "../../../components/Profile/Profile";
import { UserContext } from "../../../utils/Context";

function ProfilePageSV() {
  const { currentUser } = useContext(UserContext); 
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    
    if (!currentUser) {
      setError("Không tìm thấy thông tin người dùng. Vui lòng đăng nhập lại.");
      setLoading(false);
      return;
    }

    const fetchUserData = async () => {
      try {
        const response = await axios.get(
          `http://localhost:8080/api/user/${currentUser.id}`,
          {
            headers: {
              Authorization: `Bearer ${currentUser.token}`, 
            },
          }
        );

       
        if (!response.data || !response.data.data) {
          setError("Không tìm thấy thông tin người dùng.");
          return;
        }

        setUser(response.data.data); 
      } catch (error) {
        console.error("Failed to fetch user data:", error);
        setError("Đã xảy ra lỗi khi lấy thông tin người dùng.");
      } finally {
        setLoading(false); 
      }
    };

    fetchUserData();
  }, [currentUser]);

  if (loading) {
    return <div>Đang tải thông tin người dùng...</div>;
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  return <ProfilePage user={user} />; 
}

export default ProfilePageSV;
