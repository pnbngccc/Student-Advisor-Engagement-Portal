const express = require("express");
const ReportsController = require("../controllers/reportController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.post("/pdf", verifyToken, ReportsController.generateMentorReportPDF);
router.post("/pdf-admin", verifyToken, ReportsController.exportReport);

module.exports = router;
