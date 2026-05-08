const express = require("express");
const MentorsController = require("../controllers/mentorsController");
const verifyToken = require("../verifyToken/verifyToken");
const { upload } = require("../config/cloudinary_multer");

const router = express.Router();
router.get("/export", verifyToken, MentorsController.exportMentorsToExcel);

router.patch("/:id/restore", verifyToken, MentorsController.restoreMentor);
router.get("/", verifyToken, MentorsController.getListMentors);

router.get("/report", MentorsController.countMentors);
router.get("/:id", MentorsController.getListMentor);
router.delete("/:id", verifyToken, MentorsController.deleteMentor);
router.post(
  "/",
  verifyToken,
  upload.single("avatar"),
  MentorsController.addMentor
);
router.put(
  "/:id",
  verifyToken,
  upload.single("avatar"),
  MentorsController.updateMentor
);

module.exports = router;
