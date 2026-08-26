# Social Media Dashboard

A full-stack MERN social media dashboard with media uploads, JWT authentication, posts, likes, comments, follows, real-time messaging with Socket.IO, engagement analytics, and optional Redis notifications.

## Stack
- MongoDB + Mongoose
- Express.js
- React.js + Vite
- Node.js
- Socket.IO
- Redis (optional notification layer)
- Multer for local media uploads

## Features
- User registration/login with JWT
- User profiles
- Image/media upload endpoint
- Create and view posts
- Like/unlike posts
- Comments
- Follow/unfollow users
- Real-time direct messaging
- Engagement analytics dashboard
- Notification service using Redis when configured

## Run locally

### Backend
```bash
cd server
npm install
copy .env.example .env
npm run dev
```

### Frontend
```bash
cd client
npm install
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:5000

## Optional Redis
The application works without Redis. To enable Redis notifications, set `REDIS_URL` in `server/.env`.

## Production media note
Local `uploads/` storage is suitable for a demo/local project. For production deployment, replace it with object storage such as Cloudinary or S3.

## GitHub
Do not commit `.env` or secret keys. `.gitignore` is included.
