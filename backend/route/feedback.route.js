const express = require("express");
const FeedbacksController = require("../controllers/feedbackController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.get("/", FeedbacksController.getListFeedbacks);
router.get("/history/:id", verifyToken, FeedbacksController.getFeedbacksByUser);

router.get("/:id", FeedbacksController.getListFeedback);
router.post("/", verifyToken, FeedbacksController.addFeedback);
router.put("/:id", verifyToken, FeedbacksController.updateFeedback);
router.delete("/:id", verifyToken, FeedbacksController.deleteFeedback);

module.exports = router;
