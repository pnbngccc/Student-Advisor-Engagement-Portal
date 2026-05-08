const express = require("express");
const SubTopicsController = require("../controllers/subTopicController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.patch(
  "/:id/status",
  verifyToken,
  SubTopicsController.changeSubTopicStatus
);
router.patch("/:id/restore", verifyToken, SubTopicsController.restoreSubTopic);

router.get(
  "/pending",
  verifyToken,
  SubTopicsController.getPendingSubTopicsByUser
);

router.get("/", verifyToken, SubTopicsController.getListSubTopics);

router.get("/:id/count", SubTopicsController.countPostsBySubTopic);
router.get("/:id", verifyToken, SubTopicsController.getListSubTopic);
router.post("/", verifyToken, SubTopicsController.addSubTopic);

router.put("/:id", verifyToken, SubTopicsController.updateSubTopic);
router.put("/toggle/:id", verifyToken, SubTopicsController.toggleSubTopic);

router.delete("/:id", verifyToken, SubTopicsController.deleteSubTopic);

module.exports = router;
