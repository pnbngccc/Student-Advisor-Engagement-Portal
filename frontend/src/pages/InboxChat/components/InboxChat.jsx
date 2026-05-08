import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import "./Chat.css";
import { socket } from "../../../utils/socket";

function ChatPage() {
  const [inbox, setInbox] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const chatEndRef = useRef(null);

  const currentUserId = localStorage.getItem("userId");
  const token = localStorage.getItem("token");

  useEffect(() => {
    const handleConnect = () => {
      console.log("Connected socket:", socket.id);
      if (currentUserId) {
        socket.emit("joinUser", currentUserId);
        console.log("Joined socket with user:", currentUserId);
      }
    };

    socket.on("connect", handleConnect);

    socket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    socket.on("receiveMessage", (msg) => {
      console.log("Realtime message:", msg);
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect");
      socket.off("receiveMessage");
    };
  }, [currentUserId]);

  
  const fetchInbox = async () => {
    try {
      const res = await axios.get("http://localhost:8080/api/chat", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        const sorted = res.data.data.sort(
          (a, b) => new Date(b.lastTime) - new Date(a.lastTime)
        );
        setInbox(sorted);

       
        if (!selectedChat && sorted.length > 0) {
          selectChat(sorted[0]);
        }
      }
    } catch (err) {
      console.error("Error fetching inbox:", err);
    }
  };

  
  const selectChat = async (chat) => {
    setSelectedChat(chat);
    try {
      const res = await axios.get(
        `http://localhost:8080/api/chat/${chat.user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setMessages(res.data.data);
        setTimeout(() => {
          chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  };


  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedChat?.user?.id) return;

    const tempMessage = {
      id: "temp-" + Date.now(),
      senderId: currentUserId,
      receiverId: selectedChat.user.id,
      content: newMessage,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempMessage]);
    setNewMessage("");
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });

    try {
      const res = await axios.post(
        "http://localhost:8080/api/chat",
        {
          receiverId: selectedChat.user.id,
          content: tempMessage.content,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        const savedMsg = res.data.data;

        setMessages((prev) =>
          prev.map((m) => (m.id === tempMessage.id ? savedMsg : m))
        );

        socket.emit("sendMessage", savedMsg);
        console.log("Sent realtime:", savedMsg);
      }
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };


  useEffect(() => {
    fetchInbox();
  }, []);

  return (
    <div className="chat-page-container">
     
      <div className="chat-list-container">
        <h5>Danh sách chat</h5>
        {inbox.map((chat) => {
          const isMe = chat.senderId == currentUserId;
          const lastMsg = chat.content
            ? isMe
              ? `Bạn: ${chat.content}`
              : `${chat.user.fullname}: ${chat.content}`
            : "Chưa có tin nhắn";

          return (
            <button
              key={chat.user.id}
              className={`chat-item ${
                selectedChat?.user?.id === chat.user.id ? "active" : ""
              }`}
              onClick={() => selectChat(chat)}
            >
              <img
                src={
                  chat.user.avatar ||
                  "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                }
                alt={chat.user.fullname}
              />
              <div className="chat-info">
                <div className="name">{chat.user.fullname}</div>
                <div className="last-message">{lastMsg}</div>
              </div>
            </button>
          );
        })}
      </div>

     
      <div className="chat-window-container">
        {selectedChat ? (
          <>
            <div className="chat-messages-area">
              {messages.map((msg) => {
                const isMe = msg.senderId == currentUserId;
                return (
                  <div
                    key={msg.id}
                    className={`message-bubble ${
                      isMe ? "my-message" : "other-message"
                    }`}
                  >
                    <div className="message-content">{msg.content}</div>
                  </div>
                );
              })}
              <div ref={chatEndRef}></div>
            </div>

            <div className="chat-input-area">
              <input
                type="text"
                className="form-control"
                placeholder="Nhập tin nhắn..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              />
              <button className="btn btn-success" onClick={handleSendMessage}>
                Gửi
              </button>
            </div>
          </>
        ) : (
          <div className="text-center text-muted p-5">
            Chọn một cuộc trò chuyện
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatPage;
