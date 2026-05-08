import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2/dist/sweetalert2.js";
import "sweetalert2/dist/sweetalert2.min.css";
import "./Chatbot.css";
import travelLogo from "../../assets/image/bg-booking.jpg";
import { useNavigate } from "react-router-dom";
const API_KEY = "AIzaSyC1s2gAX8iOFd0mHVUsUTSLuCHGAvyjd4E";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Xin chào! Bạn cần hỗ trợ về thông tin gì?" },
  ]);
  const [inputValue, setInputValue] = useState("");
  const chatBodyRef = useRef(null);
  const messageInputRef = useRef(null);
  const initialInputHeight = useRef(0);

  const [studentId, setStudentId] = useState(null);
  const navigate = useNavigate();
  const scriptedResponses = [
    {
      keywords: ["hi", "xin chào", "hello", "bắt đầu"],
      response:
        "Chào bạn! Tôi là trợ lý ảo của hệ thống Advisr. Tôi có thể giúp bạn tìm cố vấn, đặt lịch hẹn hoặc giải đáp thắc mắc về quy chế.",
    },
    {
      keywords: ["cvht", "cố vấn học tập", "giảng viên hướng dẫn"],
      response:
        "Bạn muốn tra cứu thông tin CVHT của mình? Vui lòng nhập mã số sinh viên.",
    },
    {
      keywords: ["hủy lịch", "xóa lịch", "bận đột xuất", "cancel"],
      response: "Bạn có thể hủy lịch hẹn tại mục 'Lịch sử'.",
    },
    {
      keywords: ["cảnh báo học vụ", "buộc thôi học", "điểm thấp"],
      response:
        "Đây là vấn đề cấp bách. Hãy đặt lịch hẹn 'Khẩn cấp' với cố vấn học tập của bạn ngay để có phương án khắc phục.",
    },
    {
      keywords: ["cảm ơn", "thanks", "ok", "được rồi"],
      response:
        "Rất vui được hỗ trợ bạn! Nếu cần thêm thông tin, đừng ngần ngại hỏi nhé.",
    },
    {
      keywords: ["lỗi", "bug", "không load được"],
      response:
        "Xin lỗi vì sự bất tiện này. Bạn vui lòng chụp màn hình và gửi về email hỗ trợ kỹ thuật: support@advisr.edu.vn.",
    },
    {
      keywords: ["giờ làm việc", "thời gian gặp", "lịch rảnh", "khi nào"],
      response:
        "Thời gian tư vấn phụ thuộc vào lịch trình riêng của từng Cố vấn. Bạn vui lòng truy cập hồ sơ của Giảng viên để xem các khung giờ trống và đặt lịch trực tiếp trên hệ thống.",
    },
  ];

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userObj = JSON.parse(storedUser);
      if (userObj.student && userObj.student.id) {
        setStudentId(userObj.student.id);
        console.log("StudentId from localStorage:", userObj.student.id);
      }
    }
  }, []);
  useEffect(() => {
    if (messageInputRef.current) {
      initialInputHeight.current = messageInputRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchStudentProgress = async () => {
    if (!studentId) {
      console.log("No studentId available yet");
      return null;
    }
    try {
      const res = await axios.get(
        `http://localhost:8080/api/student/${studentId}/progress`
      );
      return res.data.data;
    } catch (err) {
      console.error(err);
      return null;
    }
  };
  const handleBookingQuery = async (message) => {
    const timeRegex = /(\d{1,2}:\d{2})/;
    const dateRegex = /(\d{4}-\d{2}-\d{2})|(\d{1,2}\/\d{1,2}\/\d{4})/;

    const timeMatch = message.match(timeRegex);
    const dateMatch = message.match(dateRegex);

    if (timeMatch && dateMatch) {
      let time = timeMatch[0];
      let date = dateMatch[0];

      if (date.includes("/")) {
        const parts = date.split("/");
        date = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }

      if (time.length === 4) time = "0" + time;

      try {
        setMessages((prev) => [...prev, { text: message, sender: "user" }]);

        const res = await axios.get(
          `http://localhost:8080/api/schedule/search-available?date=${date}&time=${time}`
        );

        if (res.data.success && res.data.data.length > 0) {
          const botResponse = {
            sender: "bot",
            type: "mentor_list",
            text: `Danh sách cố vấn rảnh lúc ${time} ngày ${date}:`,
            mentors: res.data.data,
          };
          setMessages((prev) => [...prev, botResponse]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              sender: "bot",
              text: `Rất tiếc, không tìm thấy cố vấn nào trống lịch vào lúc ${time} ngày ${date}.`,
            },
          ]);
        }
      } catch (error) {
        console.error("Lỗi tìm kiếm lịch:", error);

        setMessages((prev) => [
          ...prev,
          {
            sender: "bot",
            text: "Có lỗi khi tra cứu lịch. Vui lòng thử lại.",
          },
        ]);
      }
      return true;
    }
    return false;
  };

  const generateBotResponse = async (message) => {
    const lowerMessage = message.toLowerCase();

    for (const scriptedResponse of scriptedResponses) {
      for (const keyword of scriptedResponse.keywords) {
        if (lowerMessage.includes(keyword)) {
          setMessages((prev) => [
            ...prev,
            { text: message, sender: "user" },
            { text: scriptedResponse.response, sender: "bot" },
          ]);
          return;
        }
      }
    }
    if (lowerMessage.includes("trống") || lowerMessage.includes("rảnh")) {
      const isHandled = await handleBookingQuery(message);
      if (isHandled) return;
    }
    if (
      lowerMessage.includes("gpa") ||
      lowerMessage.includes("tiến độ tín chỉ") ||
      lowerMessage.includes("kết quả học tập")
    ) {
      const progress = await fetchStudentProgress();
      if (progress) {
        const botMessage = `Bạn đã hoàn thành ${progress.creditsCompleted}/${progress.creditsTotal} tín chỉ. Còn ${progress.creditsLeft} tín chỉ nữa để tốt nghiệp. GPA hiện tại là ${progress.gpa}.`;
        setMessages((prev) => [
          ...prev,
          { text: message, sender: "user" },
          { text: botMessage, sender: "bot" },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { text: message, sender: "user" },
          {
            text: "Xin lỗi, tôi không thể lấy kết quả học tập của bạn.",
            sender: "bot",
          },
        ]);
      }
      return;
    }

    const chatHistory = messages.map((msg) => ({
      role: msg.sender === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    }));
    chatHistory.push({ role: "user", parts: [{ text: message }] });

    try {
      const response = await axios.post(
        API_URL,
        { contents: chatHistory },
        { headers: { "Content-Type": "application/json" } }
      );

      const data = response.data;
      let apiResponseText = data.candidates[0].content.parts[0].text
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .trim();

      setMessages((prev) => [
        ...prev,
        { text: message, sender: "user" },
        { text: apiResponseText, sender: "bot" },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { text: message, sender: "user" },
        { text: `Error: ${error.message}`, sender: "bot", error: true },
      ]);
    }
  };

  const handleOutgoingMessage = async (e) => {
    e.preventDefault();
    const message = inputValue.trim();
    if (!message) return;

    setInputValue("");
    await generateBotResponse(message);
  };

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      inputValue.trim() &&
      !e.shiftKey &&
      window.innerWidth > 768
    ) {
      handleOutgoingMessage(e);
    }
  };

  const toggleChatbot = () => {
    setIsOpen(!isOpen);
    document.body.classList.toggle("show-chatbot");
  };

  const closeChatbotWindow = () => {
    setIsOpen(false);
    document.body.classList.remove("show-chatbot");
  };

  return (
    <div>
      <button id="chatbot-toggler" onClick={toggleChatbot}>
        <span className="material-symbols-rounded">mode_comment</span>
        <span className="material-symbols-rounded">close</span>
      </button>

      {isOpen && (
        <div className="chatbot-popup">
          <div className="chat-header">
            <div className="header-info">
              <img
                src={travelLogo}
                alt="Logo"
                className="chatbot-logo"
                style={{
                  width: "50px",
                  height: "50px",
                  border: "2px solid green",
                }}
              />
              <h2 className="logo-text">Hỗ trợ CVHT</h2>
            </div>
            <button
              id="close-chatbot"
              className="material-symbols-rounded"
              onClick={closeChatbotWindow}
            >
              keyboard_arrow_down
            </button>
          </div>

          <div className="chat-body" ref={chatBodyRef}>
            {messages.map((message, index) => (
              <div key={index} className={`message ${message.sender}-message`}>
                {message.sender === "bot" && (
                  <img
                    src={travelLogo}
                    alt="Bot"
                    className="bot-avatar"
                    style={{ border: "2px solid green" }}
                  />
                )}
                <div
                  className="message-text"
                  style={{
                    color: message.error ? "red" : "inherit",
                  }}
                >
                  <span>{message.text}</span>

                  {message.type === "mentor_list" && (
                    <ul
                      style={{
                        marginTop: "10px",
                        paddingLeft: "20px",
                        marginBottom: "0px",
                        textAlign: "left",
                      }}
                    >
                      {message.mentors.map((m) => (
                        <li key={m.id} style={{ marginBottom: "4px" }}>
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/mentor-page/${m.id}`);
                              setIsOpen(false);
                            }}
                            style={{
                              color: "#0d6efd",
                              textDecoration: "underline",
                              fontWeight: "500",
                            }}
                          >
                            {m.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="chat-footer">
            <form className="chat-form" onSubmit={handleOutgoingMessage}>
              <textarea
                placeholder="Message..."
                className="message-input"
                required
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                ref={messageInputRef}
              ></textarea>
              <div className="chat-controls">
                <button
                  type="submit"
                  id="send-message"
                  className="material-symbols-rounded"
                >
                  arrow_upward
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
