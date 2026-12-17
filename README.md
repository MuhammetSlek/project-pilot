# ProjectPilot

**ProjectPilot** is a personal project planner: create projects, break them down into tasks, and track progress at a glance. An AI assistant can suggest a first task list from a project description.

Built as the final project for the Impact Week full-stack developer bootcamp.

---

## Table of Contents

- [Overview](#overview)
- [Scope](#scope)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [AI Task Generation](#ai-task-generation)
- [Team](#team)
- [Workflow](#workflow)
- [Roadmap](#roadmap)
- [Documentation](#documentation)

---

## Overview

ProjectPilot keeps planning simple. A user creates a project, gets a suggested task list, adjusts it, and then works through the tasks while the progress bar updates. No teams, no permissions, no noise — just a clear view of what is done and what is left.

## Scope

### In scope

- Single user with login / registration (required by Impact Week)
- Multiple projects per user
- Multiple tasks per project
- Full CRUD for projects and tasks
- AI-generated task suggestions based on the project name and description
- Project progress indicator (completed tasks / total tasks)

### Out of scope

- Multi-user collaboration
- Task assignment to other people
- User roles and permissions
- Chat, calendar and notifications

These can be reconsidered only once the core application is fully functional and tested.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 + Vite |
| Backend | Node.js + Express 5 |
| Database | MongoDB Atlas + Mongoose 9 |
| AI | Groq API (server-side only) |
| Auth | JWT in an HttpOnly cookie (Bearer also accepted) |
| Tooling | npm, ESLint, Prettier |

The project follows the structure and development setup of the
[mern-stack-tutorial](https://github.com/stinie/mern-stack-tutorial): separate `frontend/` and
`backend/` folders, Vite on port `3000` with an `/api` proxy to Express on port `4000`.

## Repository Structure

```
project-pilot/
├── backend/                     # Express API
│   ├── controllers/             # Route handlers and business logic
│   │   ├── aiController.js
│   │   ├── authController.js
│   │   └── projectController.js
│   ├── middleware/              # Auth and error handling
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/                  # Mongoose schemas
│   │   ├── projectModel.js
│   │   └── userModel.js
│   ├── routes/                  # API route definitions
│   │   ├── ai.js
│   │   ├── auth.js
│   │   └── projects.js
│   ├── scripts/                 # One-off database migrations
│   ├── services/                # AI providers and external integrations
│   │   ├── aiService.js         # Picks mock or Groq
│   │   ├── mockAiService.js     # Development mock (no API calls)
│   │   └── groqService.js       # Real Groq call
│   ├── .env.example
│   ├── package.json
│   └── server.js                # App setup, DB connection, server start
├── frontend/                    # React + Vite app (owner: Christine)
│   ├── public/
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   ├── context/             # Shared project state
│   │   ├── hooks/               # Custom React hooks
│   │   ├── pages/               # Route-level views
│   │   ├── services/            # API client
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── wireframes/              # UI wireframes and design notes
├── .gitignore
├── .prettierrc
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or newer, with npm
- Git
- A MongoDB Atlas cluster with a database user and IP access configured
- A Groq API key

### Installation

Clone the repository, then install both apps:

```bash
cd backend
npm install
cd ../frontend
npm install
cd ..
```

### Backend configuration

Create your local environment file from the template:

```bash
cp backend/.env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

Fill in `backend/.env` with your MongoDB Atlas connection string, Groq API key and a long random
`JWT_SECRET`. Never commit `.env` — it is ignored by Git, and the secrets must stay on the server.

### Running the backend

```bash
cd backend
npm run dev
```

The API starts at http://localhost:4000 after a successful MongoDB connection. Check it with
http://localhost:4000/api/health.

### Backfilling usernames (optional)

Accounts still register and log in with email and password. `username` and `name` are optional
profile fields. To give existing email accounts a username derived from the part before `@`, run:

```bash
cd backend
npm run migrate:usernames
```

The script only adds a missing `username`. It keeps every `email`, password hash and `_id` intact,
so email login and projects continue to work exactly as before, and it ensures a unique, sparse
username index exists. New accounts can also pass `username` and `name` when registering.

### Running the frontend

Open a second terminal:

```bash
cd frontend
npm run dev
```

Open http://localhost:3000. Keep both terminals running: Vite forwards every request starting with
`/api` to the backend on port `4000`.

## Environment Variables

| Variable | Where | Description |
| --- | --- | --- |
| `PORT` | `backend/.env` | Express port (keep `4000` to match the Vite proxy) |
| `MONGO_URI` | `backend/.env` | MongoDB Atlas connection string |
| `GROQ_API_KEY` | `backend/.env` | Server-side Groq key, never exposed to the browser |
| `GROQ_MODEL` | `backend/.env` | Model used for task generation (default `openai/gpt-oss-120b`) |
| `MOCK_AI` | `backend/.env` | `true` returns canned task suggestions without calling Groq (development only) |
| `JWT_SECRET` | `backend/.env` | Long random string used to sign auth tokens |
| `JWT_EXPIRES_IN` | `backend/.env` | Token lifetime (default `7d`) |
| `NODE_ENV` | `backend/.env` | Optional; `production` marks the auth cookie `Secure` |

## API Reference

All routes are prefixed with `/api`. Everything except `/auth/register`, `/auth/login`,
`/auth/logout` and `/health` requires a token, sent as `Authorization: Bearer <token>` or through the
`token` cookie.

Accounts register and log in with email and password. Optional profile fields are `name` and
`username`; registration accepts an optional `confirmPassword`, and validation errors include a
`field` name so the frontend can show the message under the right input. See
[`docs/api-usage.md`](docs/api-usage.md) for the full contract.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account, returns a JWT and sets the cookie |
| `POST` | `/auth/login` | Log in, returns a JWT and sets the cookie |
| `POST` | `/auth/logout` | Clear the auth cookie |
| `GET` | `/auth/me` | Current user (protected) |
| `GET` | `/health` | Health check |
| `GET` | `/projects` | List all projects |
| `POST` | `/projects` | Create a project with optional tasks |
| `GET` | `/projects/:id` | Get one project with its tasks (accepts `_id` or `slug`) |
| `PATCH` | `/projects/:id` | Rename a project or change its description (regenerates the slug; old slugs keep working) |
| `DELETE` | `/projects/:id` | Delete a project and its tasks |
| `POST` | `/projects/:id/tasks` | Add a task to a project |
| `PATCH` | `/projects/:id/tasks/:taskId` | Rename a task or toggle it complete |
| `DELETE` | `/projects/:id/tasks/:taskId` | Delete a task |
| `POST` | `/ai/tasks` | Suggest tasks from `{ name, description }` |

Example response for a project:

```json
{
  "_id": "6750f1c2a9b4c3d4e5f60718",
  "name": "My portfolio website",
  "slug": "my-portfolio-website",
  "description": "Build a personal portfolio website.",
  "tasks": [
    { "_id": "6750f1c2a9b4c3d4e5f60719", "name": "Define the project scope", "completed": true }
  ],
  "progress": { "completed": 1, "total": 1, "percent": 100 },
  "createdAt": "2026-12-10T09:00:00.000Z",
  "updatedAt": "2026-12-10T09:00:00.000Z"
}
```

Project URLs use a readable `slug` derived from the project name (for example `my-portfolio-website`)
instead of the MongoDB id. Slugs are unique per user, get a `-2` suffix on a clash, and are regenerated
when a project is renamed. The old slug is kept in `slugHistory` and still resolves, so shared links
do not break. The slug `new` is reserved for the frontend create route, and 24-character hex slugs are
avoided because they look like MongoDB ids; both get a numeric suffix. Existing projects need the
one-time backfill before starting the updated server:

```bash
cd backend
node scripts/backfill-project-slugs.js
```

The backfill also repairs existing reserved or hex-shaped slugs and keeps the old value in
`slugHistory`. Any project endpoint accepts either the `_id` or the `slug` in the last URL segment, so
old URLs keep working while the frontend switches to slugs.

## AI Task Generation

The AI feature is deliberately narrow: it helps at **project creation only**.

1. The user enters a project name and description.
2. The frontend sends them to `POST /api/ai/tasks`.
3. The backend calls the Groq API and returns 4–8 short task titles.
4. The suggestions appear as editable tasks in the form — the user can rename, remove or add more.
5. Nothing is saved until the user clicks **Save project**, which uses the normal project endpoint.

The Groq key lives only in `backend/.env` and is used by `backend/services/groqService.js`.
The browser never sees it. If the API is unavailable, the user can still add tasks manually.

**Mock mode (development):** set `MOCK_AI=true` in `backend/.env` to return a deterministic task
list without calling Groq. The response shape is identical, so the frontend needs no change.
It is off by default and must be disabled for the final demo.

## Team

| Member | Responsibility |
| --- | --- |
| Christine | Frontend development (React + Vite) |
| Muhammed | Backend, API endpoints, database integration, repository management |
| Mohamad | MongoDB Atlas setup (pending participation) |
| Ahmad Ajjawe | Guide |

## Workflow

- **Method:** Scrum, with a written daily stand-up at 11:00 in Group 1 and scheduled team meetings.
- **Branches:** `main` stays stable. Every change goes on a short-lived branch such as
  `feature/project-crud` or `fix/task-toggle`, and is merged through a pull request.
- **Commits:** small and focused, written in the imperative mood (e.g. `add project progress bar`).
- **Pull requests:** describe what changed and why, keep them small, and request a review before
  merging.
- **Backlog:** user stories and the product backlog live in GitHub Projects.
- **Secrets:** environment files are never committed, and API keys never reach the frontend.

## Roadmap

- [x] Agree on scope and wireframes
- [x] Set up the repository with `frontend/` and `backend/` structure
- [x] Scaffold the Express API, MongoDB model and project CRUD
- [x] Add the Groq task-generation endpoint
- [ ] Frontend UI (owner: Christine)
- [x] Authentication API (register / login / logout / me with JWT)
- [ ] Wire the frontend to authentication
- [ ] Product backlog and user stories in GitHub Projects
- [ ] Sprint 1 goal and sprint backlog
- [ ] Testing
- [ ] Presentation preparation

## Documentation

- [`docs/api-usage.md`](docs/api-usage.md) — API contract and usage manual for the frontend.
- [`docs/frontend-backend-etiquette.md`](docs/frontend-backend-etiquette.md) — how the two sides
  collaborate, change the contract and debug together.
- [`docs/wireframes`](docs/wireframes) — UI wireframes and design notes.

---

Keep these documents in sync with the code. A change that affects the API should update
`docs/api-usage.md` in the same pull request.
