import express from "express";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { publishNotification } from "../services/redis.js";

const router = express.Router();
const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.get("/search", protect, async (req, res) => {
  const q = req.query.q || "";
  const users = await User.find({
    $or: [
      { username: { $regex: q, $options: "i" } },
      { name: { $regex: q, $options: "i" } }
    ]
  }).select("-password").limit(20);
  res.json(users);
});

router.get("/:username", async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
});

router.patch("/me", protect, async (req, res) => {
  const updates = {};
  if (req.body.name) updates.name = req.body.name;
  if (req.body.bio !== undefined) updates.bio = req.body.bio;
  if (req.body.password) updates.password = await bcrypt.hash(req.body.password, 12);

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select("-password");
  res.json(user);
});

router.post("/me/avatar", protect, upload.single("media"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  const avatar = `/uploads/${req.file.filename}`;
  const user = await User.findByIdAndUpdate(req.user.id, { avatar }, { new: true }).select("-password");
  res.json(user);
});

router.post("/:id/follow", protect, async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ message: "You cannot follow yourself" });

  const target = await User.findById(req.params.id);
  const me = await User.findById(req.user.id);
  if (!target || !me) return res.status(404).json({ message: "User not found" });

  const alreadyFollowing = me.following.some(id => id.toString() === target._id.toString());

  if (alreadyFollowing) {
    me.following.pull(target._id);
    target.followers.pull(me._id);
  } else {
    me.following.push(target._id);
    target.followers.push(me._id);
    await publishNotification(target._id.toString(), {
      type: "follow",
      message: `${me.username} started following you`
    });
  }

  await Promise.all([me.save(), target.save()]);
  res.json({ following: !alreadyFollowing });
});

export default router;
