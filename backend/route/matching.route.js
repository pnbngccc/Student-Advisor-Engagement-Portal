const express = require("express");
const router = express.Router();
const MatchingController = require("../controllers/matchingController");
const verifyToken = require("../verifyToken/verifyToken");

router.get("/:id", verifyToken, MatchingController.getMatchingStudentsByMentor);
router.post("/", verifyToken, MatchingController.matchMentor);

module.exports = router;
