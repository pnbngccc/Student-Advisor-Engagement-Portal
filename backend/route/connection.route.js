const express = require("express");
const ConnectionsController = require("../controllers/connectionController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();

router.get("/", verifyToken, ConnectionsController.getMyConnections);
router.get("/report", verifyToken, ConnectionsController.getMyConnectionCount);

router.post("/", verifyToken, ConnectionsController.requestConnection);
router.put("/:id", verifyToken, ConnectionsController.respondConnection); 
router.put("/:id/cancel", verifyToken, ConnectionsController.cancelConnection);



module.exports = router;
