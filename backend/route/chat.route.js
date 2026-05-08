const express = require("express");
const ChatsController = require("../controllers/chatController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.get("/", verifyToken, ChatsController.getInbox);

router.get("/:id", verifyToken, ChatsController.getConversation); 
router.post("/", verifyToken, ChatsController.sendMessage);


module.exports = router;
