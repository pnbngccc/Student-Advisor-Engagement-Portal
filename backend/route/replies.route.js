const express = require("express");
const RepliesController = require("../controllers/repliesController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.patch("/:id/restore", verifyToken, RepliesController.restoreReplies);
router.get("/", verifyToken, RepliesController.getListReply);

router.get("/:id", RepliesController.getListReplies);
router.post("/", verifyToken, RepliesController.addReplies);
router.put("/:id", verifyToken, RepliesController.updateReplies);
router.delete("/:id", verifyToken, RepliesController.deleteReplies);

module.exports = router;
