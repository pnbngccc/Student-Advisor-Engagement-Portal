const express = require("express");
const CommentsController = require("../controllers/commentController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.patch("/:id/restore", verifyToken, CommentsController.restoreComment);

router.get("/", verifyToken, CommentsController.getListComments);

router.get("/count", CommentsController.getCommentCount);
router.get("/:id", CommentsController.getListComment);
router.delete("/:id", verifyToken, CommentsController.deleteComment);
router.post("/", verifyToken, CommentsController.addComment);
router.put("/:id", verifyToken, CommentsController.updateComment);
router.put(
  "/toggle/:id",
  verifyToken,
  CommentsController.toggleCommentVisibility
);

module.exports = router;
