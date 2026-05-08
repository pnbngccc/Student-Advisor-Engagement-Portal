const express = require("express");
const PostsController = require("../controllers/postsController");
const verifyToken = require("../verifyToken/verifyToken");

const router = express.Router();
router.patch("/:id/restore", verifyToken, PostsController.restorePost);
router.get("/", verifyToken, PostsController.getListPosts);

router.get("/report", verifyToken, PostsController.countPostsByMentor);
router.get("/report-admin", verifyToken, PostsController.countAllPosts);

router.get("/:id", PostsController.getListPost);

router.delete("/:id", verifyToken, PostsController.deletePost);

router.post("/", verifyToken, PostsController.addPost);
router.put("/toggle/:id", verifyToken, PostsController.hideOrShowPost);
router.put("/:id", verifyToken, PostsController.updatePost);

module.exports = router;
