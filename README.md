# Movie Love — Premium Movie & TV Streaming Platform

Full-stack OTT movie and TV series discovery and streaming platform built with React, Vite, Tailwind CSS, GSAP, Swiper.js, Node.js, Express, MongoDB/Mongoose, JWT authentication, bcrypt password hashing, and Multer image uploads.

## Quick Start (Windows PowerShell)

```powershell
# 1. Install dependencies
npm install

# 2. Copy environment variables template
Copy-Item .env.example .env

# 3. (Optional) Edit .env to configure MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, and ADMIN_PASSWORD
# If MONGODB_URI is left empty, Movie Love uses a built-in JSON fallback store automatically.

# 4. Run full-stack development server (Frontend + Backend API on http://localhost:3000)
npm run dev

# 5. Build for production
npm run build

# 6. Run production server
npm start
```

## First-Run Admin Setup

1. Open `/admin` in your browser.
2. If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are not set in `.env`, the first-run **Claim Admin Access** form lets you create your administrator credentials securely. That bootstrap route locks automatically once an admin account exists.
3. From `/admin`, manage Movies, TV Series (with Seasons & Episodes), Categories, Users, Poster/Backdrop Uploads, and Homepage Sections.

## Deployment (Vercel + Node.js Backend + MongoDB Atlas)

- **Database**: Create a MongoDB Atlas cluster and set `MONGODB_URI` on your backend host.
- **Backend**: Deploy `server.ts` on Render, Railway, Fly.io, or Cloud Run with `PORT`, `MONGODB_URI`, `JWT_SECRET`, `APP_URL`, and `CLIENT_URL`.
- **Frontend (Vercel)**: Set `VITE_API_BASE_URL` to your deployed backend URL and configure SPA fallback rewrites to `index.html`.
