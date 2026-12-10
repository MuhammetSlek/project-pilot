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

The API client already exists in `frontend/src/services/api.js`. Use it instead of raw `fetch`:

```js
import { getProjects, createProject, updateTask } from '../services/api';
```

---

## 2. Conventions

- **Format:** JSON in, JSON out. Send `Content-Type: application/json`.
- **IDs:** strings in `_id` (MongoDB ObjectId). An extra `id` field may also appear — ignore it.
- **Dates:** ISO 8601 strings, e.g. `"2026-12-10T09:00:00.000Z"`. Use `date-fns` to format.
- **Errors:** always `{ "error": "message" }`.
- **Extra fields:** `__v`, `id` and future additions may appear. The frontend must ignore fields it
  does not use.
- **Auth:** not implemented yet. Every request is treated as the same user. JWT will add
  `Authorization: Bearer <token>` later.
- **Progress:** every project response includes a calculated `progress` object. Never compute it
  manually on the frontend.

---

## 3. Data shapes

### Project

```json
{
  "_id": "6750f1c2a9b4c3d4e5f60718",
  "name": "My portfolio website",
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

### Progress

| Field | Type | Meaning |
| --- | --- | --- |
| `completed` | number | Tasks with `completed: true` |
| `total` | number | Total tasks |
| `percent` | number | `0–100`, rounded; `0` when there are no tasks |

---

## 4. Endpoints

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
| `name` | yes | Trimmed; empty is rejected |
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

**Response `200`:** one project.

**Errors:**

| Status | When |
| --- | --- |
| `400` | `id` is not a valid ObjectId |
| `404` | No project with that id |

---

### `PATCH /api/projects/:id`

Rename a project or change its description. Only send the fields you want to change.

**Request:**

```json
{ "name": "My portfolio", "description": "Updated description" }
```

**Response `200`:** the updated project.

**Errors:** `400` invalid id or blank name, `404` not found.

> `PATCH` does not touch the task list.

---

### `DELETE /api/projects/:id`

Delete a project and all of its tasks.

**Response `200`:** the deleted project (useful for undo messages or logging).

**Errors:** `400` invalid id, `404` not found.

---

### `POST /api/projects/:id/tasks`

Add one task to a project.

**Request:**

```json
{ "name": "Write the case studies" }
```

**Response `201`:** the **updated project** (not just the new task). Read the new task from
`project.tasks`.

**Errors:**

| Status | When |
| --- | --- |
| `400` | Invalid project id, or blank/missing task name |
| `404` | Project not found |

---

### `PATCH /api/projects/:id/tasks/:taskId`

Rename a task and/or mark it complete.

**Request:**

```json
{ "completed": true }
```

```json
{ "name": "Write three case studies" }
```

**Response `200`:** the **updated project**. Task ids stay stable, so you can find the changed task
by `_id`.

**Errors:** `400` invalid project/task id or blank name, `404` project or task not found.

---

### `DELETE /api/projects/:id/tasks/:taskId`

**Response `200`:** the **updated project**.

**Errors:** `400` invalid id, `404` project or task not found.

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
| `500` | `OPENAI_API_KEY` is not configured |
| `502` | OpenAI failed (no credits, rejected key or bad response); the `error` message is safe to show |

**Mock mode (development):** with `MOCK_AI=true` in `backend/.env`, the endpoint returns a
deterministic task list without calling OpenAI. The request and response shape are identical, so no
frontend change is needed. It is off by default and must not be used for the final demo.

**Behaviour:**

- Returns 4–8 suggested tasks (maximum 10).
- Strings only, no numbering, no markdown.
- Can take several seconds — show a loading state.
- On failure, let the user add tasks manually.

---

## 5. Typical flows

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
| `401` | Not authenticated *(future)* | Redirect to login |
| `403` | Forbidden *(future)* | Show "not allowed" |
| `404` | Not found | Show "not found" or go back |
| `500` | Server error | Generic message; check backend logs |
| `502` | Upstream (OpenAI) failed | Let the user continue manually |

---

## 8. Testing with Postman / Thunder Client

1. Start the backend: `cd backend && npm run dev`.
2. Create a request: `GET http://localhost:4000/api/health`.
3. For writes, set the body to **raw → JSON** and add
   `Content-Type: application/json`.
4. Create a project, copy its `_id`, and use it in the task endpoints.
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
| `404` on a task | Task/project id typo | Re-fetch the project for current ids |
| `500` on save | Backend/DB error | Read the backend terminal log |
| `500` on AI | Missing `OPENAI_API_KEY` | Check `backend/.env` and restart |
| `progress` missing | Talking to an outdated server | Restart the backend |
| Changes not visible after restart | Older response cached in state | Refetch or use the returned project |

---

## 10. What is not built yet

- Authentication (`/api/auth/register`, `/api/auth/login`) and protected routes.
- Per-user ownership of projects.
- Pagination, search and filtering.
- Automated tests.

These will be added to this document **before** the frontend depends on them.
