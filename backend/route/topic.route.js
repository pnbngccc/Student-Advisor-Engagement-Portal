const express = require("express");
const TopicsController = require("../controllers/topicController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.patch("/:id/restore", verifyToken, TopicsController.restoreTopic);

router.get("/", verifyToken, TopicsController.getListTopics);

router.get("/:id", TopicsController.getListTopic);

router.delete("/:id", verifyToken, TopicsController.deleteTopic);
router.post("/", verifyToken, TopicsController.addTopic);
router.put("/:id", TopicsController.increaseView);
router.put("/:id", verifyToken, TopicsController.updateTopic);
router.put("/toggle/:id", verifyToken, TopicsController.toggleTopic);

router.get("/:id/count", TopicsController.countSubTopicsByTopic);

module.exports = router;
