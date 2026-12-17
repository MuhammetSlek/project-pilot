# ProjectPilot — API Usage Manual (Frontend)

Everything the frontend needs to talk to the backend. This is the contract; if the code and this
document disagree, treat it as a bug.

Related: [`frontend-backend-etiquette.md`](./frontend-backend-etiquette.md).

---

## 1. Base URL

In the frontend, **always call `/api/...`**:

```js
fetch('/api/projects');
```

Vite proxies `/api` to the Express server during development:

| Environment | Frontend calls | Actually reaches |
| --- | --- | --- |
| Development | `http://localhost:3000/api/...` | `http://localhost:4000/api/...` |
| Postman / curl | `http://localhost:4000/api/...` | the backend directly |

Do **not** hard-code `localhost:4000` in React code — it bypasses the proxy and causes CORS
problems.

The API client lives in `frontend/src/services/api.js`; the endpoints and shapes below are the
source of truth.

```js
const response = await fetch('/api/projects');
if (!response.ok) {
  const { error } = await response.json();
  throw new Error(error);
}
const projects = await response.json();
```

---

## 2. Conventions

- **Format:** JSON in, JSON out. Send `Content-Type: application/json`.
- **IDs:** strings in `_id` (MongoDB ObjectId). An extra `id` field may also appear — ignore it.
- **Dates:** ISO 8601 strings, e.g. `"2026-12-10T09:00:00.000Z"`. Use `date-fns` to format.
- **Errors:** always `{ "error": "message" }`. Field validation errors also include `"field"`,
  naming the input the message belongs to (for example `"confirmPassword"`).
- **Extra fields:** `__v`, `id` and future additions may appear. The frontend must ignore fields it
  does not use.
- **Auth:** public endpoints are `/auth/register`, `/auth/login`, `/auth/logout` and `/health`. Every
  other endpoint requires a valid token, sent as `Authorization: Bearer <token>` or through the
  `token` cookie.
- **Progress:** every project response includes a calculated `progress` object. Never compute it
  manually on the frontend.

---

## 3. Data shapes

### User

```json
{
  "_id": "6750f1c2a9b4c3d4e5f60700",
  "email": "you@example.com",
  "username": "muhammed",
  "name": "Muhammed Slek",
  "createdAt": "2026-12-10T09:00:00.000Z"
}
```

`email` and `password` are required. `name` and `username` are optional profile fields; when an
account has not set them they may be omitted from the response.

### Project

```json
{
  "_id": "6750f1c2a9b4c3d4e5f60718",
  "user": "6750f1c2a9b4c3d4e5f60700",
  "name": "My portfolio website",
  "slug": "my-portfolio-website",
  "slugHistory": [],
  "description": "Build a personal portfolio website.",
  "tasks": [
    {
      "_id": "6750f1c2a9b4c3d4e5f60719",
      "name": "Define the project scope",
      "completed": true,
      "createdAt": "2026-12-10T09:00:00.000Z",
      "updatedAt": "2026-12-10T09:00:00.000Z"
    }
  ],
  "progress": { "completed": 1, "total": 1, "percent": 100 },
  "createdAt": "2026-12-10T09:00:00.000Z",
  "updatedAt": "2026-12-10T09:00:00.000Z"
}
```

### Project slug

Every project has a `slug` next to its `_id`: a lowercase, URL-safe version of the project name.

| Project name | Slug |
| --- | --- |
| `My portfolio website` | `my-portfolio-website` |
| `Übung & Test` | `ubung-test` |
| `Projekt: Version 2!` | `projekt-version-2` |
| `!!!` | `project` |

Rules:

- Lowercased, accents stripped, and any run of characters other than letters and numbers becomes one
  hyphen. Leading and trailing hyphens are removed, maximum 60 characters.
- If the user already has a project with that slug, `-2`, `-3`, ... is appended.
- Slugs are unique per user, not globally, so two users can both own `my-portfolio-website`.
- Renaming a project regenerates its slug. Previous slugs are kept in `slugHistory` and still
  resolve, so old links keep working. Old slugs are reserved so they cannot be reused by another
  project.
- `new` is reserved because the frontend uses `/projects/new` for project creation, and a
  24-character hex slug is avoided because it would look like a MongoDB `_id`. Such names get a
  numeric suffix (for example `new-2`).
- Every project endpoint accepts either the `_id`, the current `slug` or a previous slug in place of
  `:id`, for example
  `GET /api/projects/my-portfolio-website` or `GET /api/projects/6750f1c2a9b4c3d4e5f60718`.

> The current frontend still links with `_id`. Switching links and navigation to `project.slug` is
> optional frontend work; the API accepts both, so it can be adopted incrementally.

### Progress

| Field | Type | Meaning |
| --- | --- | --- |
| `completed` | number | Tasks with `completed: true` |
| `total` | number | Total tasks |
| `percent` | number | `0–100`, rounded; `0` when there are no tasks |

---

## 4. Endpoints

### Authentication

Public endpoints. `POST /auth/register` creates an account and `POST /auth/login` signs in. Both
return a JWT in the body and also set the same token as an `HttpOnly` cookie. `GET /auth/me` returns
the current user, and `POST /auth/logout` clears the cookie.

Accounts use **email and password** to register and log in; emails are stored in lowercase. Optional
profile fields are `username` and `name`. Usernames are stored in lowercase, are 3 to 30 characters
long, and may contain letters, numbers, dots, underscores and hyphens. `confirmPassword` is optional:
clients that send it get a field-specific mismatch error, while existing clients that send only
`email` and `password` keep working. Login compares the email in lowercase, so `You@Example.com` and
`you@example.com` are the same account.

#### `POST /api/auth/register`

```json
{
  "email": "you@example.com",
  "password": "at-least-8-chars",
  "name": "Muhammed Slek",
  "username": "muhammed",
  "confirmPassword": "at-least-8-chars"
}
```

Only `email` and `password` are required; `name`, `username` and `confirmPassword` are optional.

**Response `201`:**

```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "_id": "...",
    "email": "you@example.com",
    "name": "Muhammed Slek",
    "username": "muhammed",
    "createdAt": "2026-12-10T09:00:00.000Z"
  }
}
```

Validation errors include `field`, so the frontend can show the message next to the right input:

```json
{ "error": "Passwords do not match", "field": "confirmPassword" }
```

| Status | `field` | When |
| --- | --- | --- |
| `400` | `email` | Missing or invalid email address |
| `400` | `password` | Password shorter than 8 characters |
| `400` | `confirmPassword` | Sent empty (`"Please confirm your password"`) or different from `password` (`"Passwords do not match"`) |
| `400` | `username` | Sent, but not 3 to 30 valid characters |
| `409` | `email` | Email already registered (`"An account with this email already exists"`) |
| `409` | `username` | Username already taken (`"This username is already taken"`) |

The mismatch message belongs directly under the password confirmation field in the form.

#### `POST /api/auth/login`

```json
{ "email": "you@example.com", "password": "at-least-8-chars" }
```

**Response `200`:** `{ "token": "...", "user": { ... } }`.

| Status | When |
| --- | --- |
| `400` | `"Email and password are required"` |
| `401` | `"Invalid email or password"` |

#### `GET /api/auth/me`

Requires a valid token, sent either as `Authorization: Bearer <token>` or through the `token` cookie.

**Response `200`:** `{ "user": { "_id", "email", "username", "name", "createdAt" } }` (optional fields
may be omitted when not set).

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired token |

#### `POST /api/auth/logout`

Clears the `token` cookie.

**Response `200`:** `{ "message": "Logged out" }`

#### Sending the token

There are two supported options.

1. **Bearer header** — use the token from the login or register response. This is the easiest option
   in Postman and curl.
2. **HttpOnly cookie** — the browser stores it automatically after login. Same-origin requests send it
   by default, so the frontend does not need to read or attach anything:

   ```js
   fetch('/api/projects', { credentials: 'same-origin' });
   ```

The cookie is `HttpOnly` so JavaScript cannot read it, `SameSite=Lax` to reduce CSRF risk, and
`Secure` when `NODE_ENV=production` (serve the app over HTTPS in deployment).

The token expires after `JWT_EXPIRES_IN` (default 7 days). On a `401`, the session is no longer valid:
call `/auth/logout`, then send the user back to the login screen.

---

### `GET /api/health`

Checks that the server is running.

```json
{ "status": "ok" }
```

---

### `GET /api/projects`

List all projects, newest first.

**Response `200`:** array of projects.

```json
[
  {
    "_id": "6750f1c2a9b4c3d4e5f60718",
    "name": "My portfolio website",
    "slug": "my-portfolio-website",
    "description": "Build a personal portfolio website.",
    "tasks": [],
    "progress": { "completed": 0, "total": 0, "percent": 0 },
    "createdAt": "2026-12-10T09:00:00.000Z",
    "updatedAt": "2026-12-10T09:00:00.000Z"
  }
]
```

Empty database → `[]` (not `null`, not 404).

---

### `POST /api/projects`

Create a project, optionally with its first tasks.

**Request:**

```json
{
  "name": "My portfolio website",
  "description": "Build a personal portfolio website.",
  "tasks": [
    { "name": "Define the project scope" },
    { "name": "Design the UI", "completed": true }
  ]
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Trimmed; empty is rejected. The `slug` is generated from it |
| `description` | no | Defaults to `""` |
| `tasks` | no | Array of `{ name, completed? }`; tasks without a name are ignored |

**Response `201`:** the created project.

**Errors:**

| Status | When |
| --- | --- |
| `400` | `name` missing or blank → `{ "error": "Project name is required" }` |

> Tasks are embedded in the project. Sending `tasks` in the create call is allowed and convenient
> after AI suggestions.

---

### `GET /api/projects/:id`

`:id` can be the project `_id` or its `slug`.

**Response `200`:** one project.

**Errors:**

| Status | When |
| --- | --- |
| `404` | No project with that id or slug |

---

### `PATCH /api/projects/:id`

Rename a project or change its description. Only send the fields you want to change. `:id` accepts
the project `_id` or `slug`.

**Request:**

```json
{ "name": "My portfolio", "description": "Updated description" }
```

**Response `200`:** the updated project, including its regenerated `slug` when the name changed.
The previous slug is added to `slugHistory` and continues to resolve.

**Errors:** `400` blank name, `404` not found.

> `PATCH` does not touch the task list. Renaming changes the project's URL, so read the new `slug`
> from the response.

---

### `DELETE /api/projects/:id`

Delete a project and all of its tasks. `:id` accepts the project `_id` or `slug`.

**Response `200`:** the deleted project (useful for undo messages or logging).

**Errors:** `404` not found.

---

### `POST /api/projects/:id/tasks`

Add one task to a project. `:id` accepts the project `_id` or `slug`.

**Request:**

```json
{ "name": "Write the case studies" }
```

**Response `201`:** the **updated project** (not just the new task). Read the new task from
`project.tasks`.

**Errors:**

| Status | When |
| --- | --- |
| `400` | Blank/missing task name |
| `404` | Project not found |

---

### `PATCH /api/projects/:id/tasks/:taskId`

Rename a task and/or mark it complete. `:id` accepts the project `_id` or `slug`.

**Request:**

```json
{ "completed": true }
```

```json
{ "name": "Write three case studies" }
```

**Response `200`:** the **updated project**. Task ids stay stable, so you can find the changed task
by `_id`.

**Errors:** `400` invalid task id or blank name, `404` project or task not found.

---

### `DELETE /api/projects/:id/tasks/:taskId`

`:id` accepts the project `_id` or `slug`.

**Response `200`:** the **updated project**.

**Errors:** `400` invalid task id, `404` project or task not found.

---

### `POST /api/ai/tasks`

Suggest a starting task list from a project name and description. **Does not save anything.**

**Request:**

```json
{
  "name": "My portfolio website",
  "description": "Build a personal portfolio website to showcase my development projects."
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Used as the main prompt |
| `description` | no | Helps produce relevant tasks |

**Response `200`:**

```json
{
  "tasks": [
    "Define the site goals and audience",
    "Sketch the page layout",
    "Build the project cards",
    "Add responsive styling",
    "Deploy the site"
  ]
}
```

| Status | When |
| --- | --- |
| `400` | Missing/blank project name |
| `500` | `GROQ_API_KEY` is not configured |
| `502` | Groq failed (rate limit, rejected key or bad response); the `error` message is safe to show |

**Mock mode (development):** with `MOCK_AI=true` in `backend/.env`, the endpoint returns a
deterministic task list without calling Groq. The request and response shape are identical, so no
frontend change is needed. It is off by default and must not be used for the final demo.

**Behaviour:**

- Returns 4–8 suggested tasks (maximum 10).
- Strings only, no numbering, no markdown.
- Can take several seconds — show a loading state.
- On failure, let the user add tasks manually.

---

## 5. Typical flows

These examples assume the helpers in `frontend/src/services/api.js`.

### List projects

```js
const projects = await getProjects();
```

### Create a project manually

```js
const project = await createProject({
  name,
  description,
  tasks: tasks.map((task) => ({ name: task })),
});
```

### Create a project with AI suggestions

1. Ask for suggestions (nothing saved):
   ```js
   const { tasks: suggested } = await suggestTasks({ name, description });
   ```
2. Show them as editable rows; the user may rename, remove or add more.
3. Save the final list in one request:
   ```js
   const project = await createProject({
     name,
     description,
     tasks: suggested.map((task) => ({ name: task })),
   });
   ```

### Toggle a task

```js
const updatedProject = await updateTask(projectId, taskId, { completed: true });
setProject(updatedProject); // the whole project comes back
```

### Delete a task

```js
const updatedProject = await deleteTask(projectId, taskId);
setProject(updatedProject);
```

---

## 6. Error handling pattern

`services/api.js` throws an `Error` whose message is the backend `error` string. Display it
directly:

```js
try {
  await createProject(payload);
} catch (error) {
  setError(error.message); // e.g. "Project name is required"
}
```

Network failure (backend down) surfaces as `Failed to fetch` in the browser — show a friendlier
message such as "Cannot reach the server."

---

## 7. Status codes

| Code | Meaning | Frontend reaction |
| --- | --- | --- |
| `200` | OK | Use the response |
| `201` | Created | Use the response, then navigate or refresh |
| `400` | Bad request | Show the `error` message |
| `401` | Not authenticated | Clear the token, redirect to login |
| `403` | Forbidden | Show "not allowed" |
| `404` | Not found | Show "not found" or go back |
| `409` | Conflict | Email already registered, or username already taken |
| `500` | Server error | Generic message; check backend logs |
| `502` | Upstream (Groq) failed | Let the user continue manually |

---

## 8. Testing with Postman / Thunder Client

1. Start the backend: `cd backend && npm run dev`.
2. Create a request: `GET http://localhost:4000/api/health`.
3. For writes, set the body to **raw → JSON** and add
   `Content-Type: application/json`.
4. Create a project, then use either its `_id` or its `slug` in the task endpoints.
5. Test at least one bad case: blank `name` → expect `400`.

Save the collection to the repo later so everyone uses the same requests.

---

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `Failed to fetch` / connection refused | Backend not running | Start it; check port `4000` |
| HTML page instead of JSON | Wrong URL or proxy missing | Use `/api/...` in the frontend |
| Empty list | No projects yet, or wrong database | Create one; check `MONGO_URI` |
| `400` on create | `name` blank/missing | Send a non-empty name |
| `401` on any request | Missing/expired token | Log in again and resend `Authorization` |
| `404` on a task | Task/project id typo | Re-fetch the project for current ids |
| `500` on save | Backend/DB error | Read the backend terminal log |
| `500` on AI | Missing `GROQ_API_KEY` | Check `backend/.env` and restart |
| `progress` missing | Talking to an outdated server | Restart the backend |
| Changes not visible after restart | Older response cached in state | Refetch or use the returned project |

---

## 10. What is not built yet

- Any optional frontend enhancements for `name`, `username` or `confirmPassword` (owner: Christine).
- Pagination, search and filtering.
- Automated tests.

These will be added to this document **before** the frontend depends on them.
