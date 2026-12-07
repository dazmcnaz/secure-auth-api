# Secure Auth API (Node.js, Express, MongoDB)

![CI](https://github.com/dazmcnaz/secure-auth-api/actions/workflows/ci.yml/badge.svg)

A REST API for user registration, login and role-based access. It is built with Node.js, Express and MongoDB.
It covers the core security layers, from bcrypt password hashing and JWTs in httpOnly cookies to admin-only routes.
It's tested with Jest and Supertest, runs in Docker, and every push is checked by GitHub Actions.

Live demo: https://secure-auth-api-spyi.onrender.com/health
> It is live on the free tier: sleeps after 15 minutes idle and the first request after this takes around a minute.

---

## Security, layer by layer

| Layer | What it does | Where |
| --- | --- | --- |
| Headers | `helmet` sets security headers (CSP, HSTS, no-sniff, frame protection) | `src/app.js` |
| CORS | Only the front end's origin (`CLIENT_ORIGIN`) may call the API with credentials | `src/app.js` |
| Abuse | `express-rate-limit`: 5 attempts per 15 minutes on register and login; 10 kb JSON body limit | `src/middleware/rateLimiters.js` |
| Validation | `typeof` checks reject query-operator payloads like `{"$ne": null}`; email format; password 8-72 characters | `src/middleware/validateAuthInput.js` |
| Mass assignment | Only `email` and `password` are read from the body; role is always set to `user` on the server | `src/controllers/authController.js` |
| Passwords | bcrypt with cost 12; the hash field is `select: false`, so it is never returned | `src/models/User.js` |
| Authentication | 15-minute JWT (`sub`, `role`, HS256) in an `httpOnly`, `SameSite=Strict` cookie (`Secure` in production); same 401 message for a wrong email or password | `src/controllers/authController.js` |
| Authorisation | `protect` verifies the token (401 if missing or invalid); `requireRole('admin')` checks the role (403 if wrong) | `src/middleware/authMiddleware.js` |
| Errors | Generic 500 with no stack trace; malformed JSON returns 400 | `src/app.js` |
| Enumeration | Login always runs a bcrypt compare against a `DUMMY_HASH` so that response time doesn't reveal existing accounts. | `src/controllers/authController.js` |
| Race conditions | Unique index on email so that a duplicate-key error (`11000`) is returned as 409. | `src/controllers/authController.js`, `src/models/User.js` |

HttpOnly cookie was chosen over localStorage for the token to block JavaScript from reading the token. This protects it from theft during XSS attacks. Cookies bring CSRF risk instead, which `SameSite=Strict` handles.

---

## Endpoints

| Method | Path | Auth | Success | Errors |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | None | 201 `{ user: { id, email, role } }` | 400 invalid input, 409 email taken, 429 rate limited |
| POST | `/api/auth/login` | None | 200 `{ user }` and sets the `token` cookie | 400 invalid input, 401 invalid credentials, 429 rate limited |
| GET | `/api/users/me` | Logged in | 200 `{ user: { id, email, role } }` | 401 no or invalid token, 404 user deleted |
| DELETE | `/api/users/:id` | Admin | 204 | 400 invalid id, 401, 403 not admin, 404 not found |
| GET | `/health` | None | 200 `{ status: 'ok' }` | none |

---

## Run locally

Needs Node 22 and MongoDB (the quickest way is Docker).

```bash
git clone https://github.com/dazmcnaz/secure-auth-api.git
cd secure-auth-api
npm install
cp .env.example .env                                # fill in JWT_SECRET (see below)
docker run -d --name mongo -p 27017:27017 mongo:7
npm start                                           # API on http://localhost:3000
```

Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## Run with Docker

```bash
docker build -t secure-auth-api .
docker run --rm -p 3000:3000 --env-file .env \
  -e MONGO_URI=mongodb://host.docker.internal:27017/secure-auth-api \
  secure-auth-api
```

The image is multi-stage, installs production dependencies only (`npm ci --omit=dev`) and runs as the non-root `node` user. Secrets are passed in at run time, never baked into the image.

A `HEALTHCHECK` calls `/health` every 30 seconds; `docker ps` shows the container as **(healthy)** once it passes.

---

## Tests and CI

```bash
npm test
```

Integration tests with Jest and Supertest run against a separate `secure-auth-api-test` database:
- register returns 201 and never exposes `passwordHash`
- registering the same email twice returns 409
- a query operator in place of the email returns 400
- a wrong password returns 401 and sets no cookie
- `/api/users/me` returns 401 without a cookie and 200 after logging in
- `GET /health` returns 200
- non-admin deleting returns 403 and admin returns 204 (confirm user is gone)
- invalid id returns 400 and unknown id returns 404 

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and pull request. It starts a MongoDB service container, runs `npm ci` and `npm test`, then checks that the Docker image builds.

---

## Deployment

- Render web service built from the Dockerfile (free tier). Auto-deploys on push to `main` after CI passes.
- Render health check path is `/health` so a broken deploy never replaces a working one.
- Environment variables set in the dashboard:
  - Secrets: `JWT_SECRET`, `MONGO_URI`
  - Config: `CLIENT_ORIGIN`, `EXPOSE_IP`, `NODE_ENV`, `TRUST_PROXY_HOPS`
- `EXPOSE_IP=true` turns on a temporary /ip route to check the proxy chain (off in production).
- `PORT` comes from the platform.
- `TRUST_PROXY_HOPS=3` because the chain is Cloudflare &rarr; Render's load balancer &rarr; app.
  - The rate limiter sees the real client IP, not the load balancer's.
- MongoDB Atlas free cluster, separate prod database and least-privilege user. Network access limited to Render's outbound IP ranges - password and TLS remain as main protection.

---

## Project structure

```
src/
  app.js
  server.js
  models/User.js
  controllers/
  middleware/
  routes/
__tests__/auth.test.js
```

---

## What I'd add next

- Azure deployment (chose Render due to free accessibility)
- Redis store for rate limiting across instances
- Logout and token refresh
- An account lockout and MFA
- Add readiness check that pings MongoDB

## Tech

Node.js 22, Express 5, MongoDB with Mongoose 8, bcrypt, jsonwebtoken, helmet, cors, express-rate-limit, Jest, Supertest, Docker, GitHub Actions.
