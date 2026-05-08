const express = require("express");
const AuthController = require("../controllers/authController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.post("/login", AuthController.loginStep1);

router.post("/login/2fa", AuthController.loginStep2);


router.post("/logout", AuthController.logout);

router.post("/2fa/enable", verifyToken, AuthController.enable2FA);

router.post("/2fa/verify", verifyToken, AuthController.verify2FASetup);
router.get("/2fa/status", verifyToken, AuthController.get2FAStatus);
router.get("/auditlogs", verifyToken, AuthController.getAuditLogs);

module.exports = router;
