import express from "express";
import multer from "multer";
import Post from "../models/Post.js";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { publishNotification } from "../services/redis.js";

const router = express.Router();
const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.get("/", protect, async (req, res) => {
  const posts = await Post.find()
    .populate("author", "name username avatar")
    .populate("comments.user", "name username avatar")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(posts);
});

router.post("/", protect, upload.single("media"), async (req, res) => {
  try {
    const mediaUrl = req.file ? `/uploads/${req.file.filename}` : "";
    const mediaType = req.file?.mimetype?.startsWith("video") ? "video" : req.file ? "image" : "none";

    const post = await Post.create({
      author: req.user.id,
      caption: req.body.caption || "",
      mediaUrl,
      mediaType
    });

    res.status(201).json(await post.populate("author", "name username avatar"));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.post("/:id/like", protect, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const exists = post.likes.some(id => id.toString() === req.user.id);
  if (exists) post.likes.pull(req.user.id);
  else {
    post.likes.push(req.user.id);
    if (post.author.toString() !== req.user.id) {
      await publishNotification(post.author.toString(), {
        type: "like",
        message: `${req.user.username || "Someone"} liked your post`
      });
    }
  }

  await post.save();
  res.json({ liked: !exists, likes: post.likes.length });
});

router.post("/:id/comments", protect, async (req, res) => {
  if (!req.body.text?.trim()) return res.status(400).json({ message: "Comment cannot be empty" });

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  post.comments.push({ user: req.user.id, text: req.body.text.trim() });
  await post.save();
  await publishNotification(post.author.toString(), {
    type: "comment",
    message: `${req.user.username || "Someone"} commented on your post`
  });

  await post.populate("comments.user", "name username avatar");
  res.json(post.comments.at(-1));
});

export default router;
