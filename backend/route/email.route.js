const express = require("express");
const EmailController = require("../controllers/emailController.js");

const router = express.Router();

router.post("/send", EmailController.sendEmail);

module.exports = router;
