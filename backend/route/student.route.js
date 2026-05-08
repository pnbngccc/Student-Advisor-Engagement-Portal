  const express = require("express");
  const StudentsController = require("../controllers/studentsController");
  const verifyToken = require("../verifyToken/verifyToken");
  const { upload } = require("../config/cloudinary_multer");
  const multer = require("multer");
  const router = express.Router();
  const uploadFile = multer({ dest: "uploads/" });

  router.get("/export", verifyToken, StudentsController.exportStudentsToExcel);

  router.patch("/:id/restore", verifyToken, StudentsController.restoreStudent);
  router.get("/:id/progress", StudentsController.getStudentProgress);
  router.get("/report", StudentsController.countStudents);
  router.get("/:id", StudentsController.getListStudent);
  router.get("/", verifyToken, StudentsController.getListStudents);
  router.delete("/:id", verifyToken, StudentsController.deleteStudent);
  router.post(
    "/",
    verifyToken,
    upload.single("avatar"),
    StudentsController.addStudent
  );
  router.post(
    "/assign-mentor",
    verifyToken,
    StudentsController.assignMentorToStudent
  );
  router.post(
    "/import",
    verifyToken,
    uploadFile.single("file"),
    StudentsController.importStudents
  );
  router.put(
    "/:id",
    verifyToken,
    upload.single("avatar"),
    StudentsController.updateStudent
  );
  module.exports = router;
