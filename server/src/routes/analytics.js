import express from "express";
import Post from "../models/Post.js";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/me", protect, async (req, res) => {
  const [user, posts] = await Promise.all([
    User.findById(req.user.id).select("followers following"),
    Post.find({ author: req.user.id }).select("likes comments createdAt")
  ]);

  const totalLikes = posts.reduce((sum, p) => sum + p.likes.length, 0);
  const totalComments = posts.reduce((sum, p) => sum + p.comments.length, 0);

  res.json({
    posts: posts.length,
    followers: user.followers.length,
    following: user.following.length,
    likes: totalLikes,
    comments: totalComments,
    engagement: totalLikes + totalComments
  });
});

export default router;
