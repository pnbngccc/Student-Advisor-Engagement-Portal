const { Notifications } = require("../model");
const { userSockets } = require("./socketManager");

const createNotification = async (
  userId,
  messages,
  type = "system",
  appointmentId = null,
  ioInstance = null 
) => {
  const notification = await Notifications.create({
    userId,
    messages,
    appointmentId,
    type,
    is_read: false,
  });

  if (ioInstance) {
    const socketId = userSockets.get(String(userId));
    if (socketId) {
      ioInstance.to(socketId).emit("newNotification", notification);
      console.log(`Sent realtime notification to user ${userId}`);
    }
  }

  return notification;
};
module.exports = {
  createNotification,
};
