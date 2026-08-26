import { createClient } from "redis";

let redis = null;

export async function initRedis() {
  if (!process.env.REDIS_URL) {
    console.log("Redis not configured; notifications use Socket.IO only.");
    return;
  }

  try {
    redis = createClient({ url: process.env.REDIS_URL });
    redis.on("error", error => console.error("Redis error:", error.message));
    await redis.connect();
    console.log("Redis connected");
  } catch (error) {
    console.error("Redis connection failed:", error.message);
    redis = null;
  }
}

export async function publishNotification(userId, notification) {
  if (!redis) return;
  await redis.publish(`notifications:${userId}`, JSON.stringify(notification));
}
