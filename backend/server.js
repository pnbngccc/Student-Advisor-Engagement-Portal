const dotenv = require("dotenv");
require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { connectDB } = require("./config/database");
const authRoute = require("./route/auth.route");
const mentorRoute = require("./route/mentor.route");
const studentRoute = require("./route/student.route");
const postRoute = require("./route/post.route");
const commentRoute = require("./route/comment.route");
const userRoute = require("./route/user.route");
const topicRoute = require("./route/topic.route");
const appointmentRoute = require("./route/appointment.route");
const mentorappointmentRoute = require("./route/mentorAppointment.route");
const appointmentparticipantRoute = require("./route/appointmentparticipants.route");
const scheduleRoute = require("./route/schedule.route");

const connectionRoute = require("./route/connection.route");
const matchingRoute = require("./route/matching.route");
const chatRoute = require("./route/chat.route");
const reportRoute = require("./route/report.route");
const feedbackRoute = require("./route/feedback.route");
const subTopicRoute = require("./route/subTopic.route");
const notificationRoute = require("./route/notifications.route");
const emailRoute = require("./route/email.route");
const repliesRoute = require("./route/replies.route");
const { userSockets } = require("./service/socketManager");
const {
  startReminderCron,
  startMissedAppointmentCron,
} = require("./jobs/reminderJob");

const bodyParser = require("body-parser");
const cors = require("cors");

dotenv.config();
const app = express();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));
app.use("/uploads", express.static("uploads"));

const PORT = process.env.PORT || 8080;

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("joinUser", (userId) => {
    if (!userId) return;
    userSockets.set(String(userId), socket.id);
    socket.userId = userId;
    console.log(`User ${userId} connected with socket ${socket.id}`);
    console.log("Current user map:", Object.fromEntries(userSockets));
  });

  socket.on("sendMessage", (msg) => {
    console.log("Message:", msg);
    const receiverSocketId = userSockets.get(String(msg.receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("receiveMessage", msg);
      console.log(
        `Delivered to user ${msg.receiverId} (socketId: ${receiverSocketId})`
      );
    } else {
      console.log(`User ${msg.receiverId} is offline`);
    }
  });

  socket.on("sendNotification", (notification) => {
    console.log("Notification:", notification);
    const receiverSocketId = userSockets.get(String(notification.receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newNotification", notification);
      console.log(
        `Delivered notification to user ${notification.receiverId} (socketId: ${receiverSocketId})`
      );
    } else {
      console.log(`User ${notification.receiverId} is offline`);
    }
  });

  socket.on("disconnect", () => {
    if (socket.userId) {
      userSockets.delete(String(socket.userId));
      console.log(`User ${socket.userId} disconnected`);
      console.log("Current user map:", Object.fromEntries(userSockets));
    }
  });
});
app.use((req, res, next) => {
  req.io = io;
  next();
});

const startServer = async () => {
  await connectDB();
  app.use("/api/auth", authRoute);
  app.use("/api/mentor", mentorRoute);
  app.use("/api/student", studentRoute);
  app.use("/api/comment", commentRoute);
  app.use("/api/user", userRoute);
  app.use("/api/topic", topicRoute);
  app.use("/api/post", postRoute);
  app.use("/api/appointment", appointmentRoute);
  app.use("/api/mentorappointment", mentorappointmentRoute);
  app.use("/api/appointmentparticipant", appointmentparticipantRoute);
  app.use("/api/connection", connectionRoute);
  app.use("/api/matching", matchingRoute);
  app.use("/api/chat", chatRoute);
  app.use("/api/report", reportRoute);
  app.use("/api/notifications", notificationRoute);
  app.use("/api/email", emailRoute);
  app.use("/api/feedback", feedbackRoute);
  app.use("/api/subtopic", subTopicRoute);
  app.use("/api/replies", repliesRoute);
  app.use("/api/schedule", scheduleRoute);

  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};
startReminderCron();
startMissedAppointmentCron();
startServer();
