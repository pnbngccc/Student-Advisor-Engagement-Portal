const express = require("express");
const UserController = require("../controllers/userController");
const verifyToken = require("../verifyToken/verifyToken");
const { upload } = require("../config/cloudinary_multer");

const router = express.Router();

router.get("/", UserController.getListUsers);
router.get("/:id", UserController.getListUser);

router.put(
  "/:id",
  verifyToken,
  upload.single("avatar"),
  UserController.updateUser
);

router.delete("/:id", verifyToken, UserController.deleteUser);

module.exports = router;
