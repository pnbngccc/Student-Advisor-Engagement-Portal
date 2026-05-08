import React, { useState, useContext, useEffect, useCallback } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import "./AdvisorMatching.css";
import { UserContext } from "../../utils/Context";

export default function AdvisorMatchingModal({ onClose }) {
  const { currentUser, setCurrentUser } = useContext(UserContext);
  const [isMatching, setIsMatching] = useState(false);

  const [selectedMajor, setSelectedMajor] = useState(currentUser?.major || "");
  const [selectedGoal, setSelectedGoal] = useState(currentUser?.goal || "");
  const [selectedTopic, setSelectedTopic] = useState(currentUser?.topic || "");

  const [matchedMentorsList, setMatchedMentorsList] = useState([]);
  const [currentMentorIndex, setCurrentMentorIndex] = useState(0);
  const [displayedMentorIds, setDisplayedMentorIds] = useState([]);

  const currentAdvisor = matchedMentorsList[currentMentorIndex];

  useEffect(() => {
    if (currentUser) {
      setSelectedMajor(currentUser.major || "");
      setSelectedGoal(currentUser.goal || "");
      setSelectedTopic(currentUser.topic || "");
    }
  }, [currentUser]);

  const startMatchingProcess = useCallback(
    async (isSeekingNext = false) => {
      if (!currentUser)
        return Swal.fire("Thông báo", "Bạn chưa đăng nhập!", "warning");
      if (!selectedMajor || !selectedGoal || !selectedTopic)
        return Swal.fire(
          "Thông báo",
          "Vui lòng điền đầy đủ tiêu chí!",
          "warning"
        );

      setIsMatching(true);
      const token = localStorage.getItem("token");

      try {
        const studentData = {
          fullname: currentUser.fullname,
          username: currentUser.username,
          email: currentUser.email,
          phone: currentUser.phone,
          major: selectedMajor,
          topic: selectedTopic,
          goal: selectedGoal,
        };

        await axios.put(
          `http://localhost:8080/api/student/${currentUser.student.id}`,
          studentData,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setCurrentUser((prev) => ({
          ...prev,
          major: selectedMajor,
          topic: selectedTopic,
          goal: selectedGoal,
          student: {
            ...prev.student,
            major: selectedMajor,
            topic: selectedTopic,
            goal: selectedGoal,
          },
        }));

        let previousMentorIdForBackend = null;
        if (currentAdvisor) {
          previousMentorIdForBackend = currentAdvisor.id;
        }

        const matchingData = {
          studentId: currentUser.student.id,
          major: selectedMajor,
          topic: selectedTopic,
          goal: selectedGoal,
          previousMentorId: previousMentorIdForBackend,
          displayedMentorIds: isSeekingNext ? displayedMentorIds : [],
        };

        const res = await axios.post(
          "http://localhost:8080/api/matching",
          matchingData,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res.data.mentors && res.data.mentors.length > 0) {
          if (res.data.isReset) {
            Swal.fire(
              "Thông báo",
              "Bạn đã xem hết danh sách. Bắt đầu lại từ đầu!",
              "info"
            );
            setDisplayedMentorIds([res.data.mentors[0].id]);
            setMatchedMentorsList(res.data.mentors);
            setCurrentMentorIndex(0);
          } else if (!isSeekingNext) {
            setMatchedMentorsList(res.data.mentors);
            setCurrentMentorIndex(0);
            setDisplayedMentorIds([res.data.mentors[0].id]);
          } else {
            const nextIndex = currentMentorIndex + 1;
            if (nextIndex < matchedMentorsList.length) {
              setCurrentMentorIndex(nextIndex);
              setDisplayedMentorIds((prev) => [
                ...prev,
                matchedMentorsList[nextIndex].id,
              ]);
            } else {
              setMatchedMentorsList(res.data.mentors);
              setCurrentMentorIndex(0);
              setDisplayedMentorIds([res.data.mentors[0].id]);
            }
          }
          console.log(
            "Mentor được hiển thị:",
            res.data.mentors[currentMentorIndex]?.fullname
          );
        } else {
          Swal.fire(
            "Thông báo",
            res.data.message || "Không tìm thấy cố vấn phù hợp!",
            "info"
          );
          setMatchedMentorsList([]);
          setCurrentMentorIndex(0);
          setDisplayedMentorIds([]);
        }
      } catch (err) {
        console.error("[Matching error]:", err);
        Swal.fire("Lỗi", "Không thể ghép cặp. Thử lại sau!", "error");
        setMatchedMentorsList([]);
        setCurrentMentorIndex(0);
        setDisplayedMentorIds([]);
      }
      setIsMatching(false);
    },
    [
      currentUser,
      selectedMajor,
      selectedGoal,
      selectedTopic,
      currentAdvisor,
      displayedMentorIds,
      matchedMentorsList,
      currentMentorIndex,
      setCurrentUser,
    ]
  );

  const handleConnect = async (mentorId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        "http://localhost:8080/api/connection",
        { studentId: currentUser.student.id, mentorId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        Swal.fire(
          "Thành công!",
          res.data.message || "Yêu cầu kết nối đã được gửi.",
          "success"
        );

        setMatchedMentorsList((prevList) =>
          prevList.map((mentor, index) =>
            index === currentMentorIndex
              ? { ...mentor, connectionStatus: "pending" }
              : mentor
          )
        );
      } else {
        Swal.fire(
          "Thông báo",
          res.data.message || "Không thể gửi yêu cầu.",
          "info"
        );
        const status = res.data.message?.includes("connected")
          ? "accepted"
          : res.data.message?.includes("waiting")
          ? "pending"
          : null;
        if (status) {
          setMatchedMentorsList((prevList) =>
            prevList.map((mentor, index) =>
              index === currentMentorIndex
                ? { ...mentor, connectionStatus: status }
                : mentor
            )
          );
        }
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Lỗi!", "Không thể gửi yêu cầu.", "error");
    }
  };

  const handleSeekNextAdvisor = () => {
    if (currentMentorIndex < matchedMentorsList.length - 1) {
      const nextIndex = currentMentorIndex + 1;
      setCurrentMentorIndex(nextIndex);

      setDisplayedMentorIds((prev) => [
        ...prev,
        matchedMentorsList[nextIndex].id,
      ]);
    } else {
      startMatchingProcess(true);
    }
  };

  return (
    <div className="advisor-modal">
      <div className="modal-header">
        <h5 className="modal-title">Để chúng tôi tìm cho bạn nhé?</h5>
        <button className="btn-close" onClick={onClose}></button>
      </div>

      <div className="modal-body">
        <div className="criteria-selection mb-3">
          <label>Ngành nghề:</label>
          <select
            value={selectedMajor}
            onChange={(e) => setSelectedMajor(e.target.value)}
            className="form-select mb-2"
          >
            <option value="">Chọn ngành</option>
            <option value="CNTT">CNTT</option>
            <option value="Kinh tế">Kinh tế</option>
            <option value="Ngôn ngữ">Ngôn ngữ</option>
          </select>

          <label>Mục tiêu:</label>
          <select
            value={selectedGoal}
            onChange={(e) => setSelectedGoal(e.target.value)}
            className="form-select mb-2"
          >
            <option value="">Chọn mục tiêu</option>
            <option value="Học tập">Học tập</option>
            <option value="Nghiên cứu">Nghiên cứu</option>
            <option value="Phát triển nghề nghiệp">
              Phát triển nghề nghiệp
            </option>
          </select>

          <label>Chủ đề:</label>
          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="form-select mb-2"
          >
            <option value="">Chọn chủ đề</option>
            <option value="AI & ML">AI & ML</option>
            <option value="Web Development">Web Development</option>
            <option value="Kinh tế số">Kinh tế số</option>
          </select>
        </div>

        <div className="d-flex justify-content-around align-items-center mt-3">
          <div className="profile-card mentee text-center p-3 ">
            <img
              src={
                currentUser?.avatar ||
                "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
              }
              className="rounded-circle mb-2"
              style={{ width: "50px", height: "50px", objectFit: "cover" }}
              alt="Mentee Avatar"
            />
            <div
              className="advisor-info mt-2 p-3 rounded"
              style={{ background: "#f8f9fa" }}
            >
              <h5>{currentUser?.fullname}</h5>
              <div className="mb-2">
                <span className="fw-semibold text-secondary">Ngành nghề: </span>
                <span className="text-muted">{currentUser?.major}</span>
              </div>
              <div className="mb-2" style={{ whiteSpace: "nowrap" }}>
                <span className="fw-semibold text-secondary">
                  Chủ đề cần được hỗ trợ:{" "}
                </span>
                <span className="text-muted">{currentUser?.topic}</span>
              </div>
              <div className="mb-2" style={{ whiteSpace: "nowrap" }}>
                <span className="fw-semibold text-secondary">
                  Mục tiêu học tập:{" "}
                </span>
                <span className="text-muted">{currentUser?.goal}</span>
              </div>
            </div>
          </div>

          <div className="text-center">
            {isMatching ? (
              <div className="big-spinner"></div>
            ) : (
              <h4 className="my-4">VS</h4>
            )}
          </div>

          <div className="profile-card advisor text-center p-3">
            {isMatching ? (
              <>
                <img
                  src="https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                  alt="Loading"
                  className="rounded-circle mb-2"
                  style={{ width: "50px", height: "50px", objectFit: "cover" }}
                />
                <h5>Đang tìm...</h5>
              </>
            ) : currentAdvisor ? (
              <>
                <img
                  src={
                    currentAdvisor.avatar ||
                    "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                  }
                  alt={currentAdvisor.fullname}
                  className="rounded-circle mb-2"
                  style={{ width: "50px", height: "50px", objectFit: "cover" }}
                />
                <h5>{currentAdvisor.fullname}</h5>
                <div
                  className="advisor-info mt-2 p-3 rounded"
                  style={{ background: "#f8f9fa" }}
                >
                  <div className="mb-2" style={{ whiteSpace: "nowrap" }}>
                    <span className="fw-semibold text-secondary">
                      Chuyên môn:{" "}
                    </span>
                    <span className="text-muted">
                      {currentAdvisor.specialization}
                    </span>
                  </div>

                  <div className="mb-2">
                    <span className="fw-semibold text-secondary">
                      Chủ đề có thể hỗ trợ:{" "}
                    </span>
                    <span className="text-muted">{currentAdvisor.topic}</span>
                  </div>

                  <div className="mb-2" style={{ whiteSpace: "nowrap" }}>
                    {" "}
                    <span className="fw-semibold text-secondary">
                      Mục tiêu hỗ trợ sinh viên:{" "}
                    </span>
                    <span className="text-muted">{currentAdvisor.goal}</span>
                  </div>
                </div>

                {currentAdvisor.connectionStatus === "accepted" ? (
                  <button className="btn btn-secondary mt-2" disabled>
                    Đã kết nối
                  </button>
                ) : currentAdvisor.connectionStatus === "pending" ? (
                  <button className="btn btn-warning mt-2" disabled>
                    Đang chờ mentor duyệt...
                  </button>
                ) : (
                  <button
                    className="btn btn-success mt-2"
                    onClick={() => handleConnect(currentAdvisor.id)}
                  >
                    Kết nối
                  </button>
                )}
              </>
            ) : (
              <button
                className="btn btn-success"
                onClick={() => startMatchingProcess(false)}
              >
                Ghép cặp
              </button>
            )}
          </div>
        </div>

        {!isMatching && matchedMentorsList.length > 0 && (
          <div className="text-center mt-3">
            <button
              className="btn btn-outline-secondary"
              onClick={handleSeekNextAdvisor}
            >
              Tìm cố vấn khác ({currentMentorIndex + 1}/
              {matchedMentorsList.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
