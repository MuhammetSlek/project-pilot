# Frontend ↔ Backend Etiquette

How we work together on ProjectPilot so that neither side blocks the other and small changes do not
become big surprises.

**Audience:** Christine (frontend), Muhammed (backend), Mohamad (database/support).

---

## 1. The contract is the product

The frontend and backend only ever meet at the **API contract**: the list of endpoints, the exact
request bodies and the exact response shapes.

- The contract lives in [`api-usage.md`](./api-usage.md).
- If the contract and the code disagree, that is a bug — fix one of them in the same PR.
- Anyone can propose a change; nobody changes it silently.

**Rule:** agree on the endpoint before either side writes code. A five-minute conversation or a
message with one example JSON saves hours.

---

## 2. Who owns what

| Area | Owner | Everyone else |
| --- | --- | --- |
| React pages, components, styling, state | Christine | Reviews, reports contract problems |
| Express routes, controllers, models, validation, errors | Muhammed | Reviews, consumes responses |
| MongoDB Atlas access, collections, indexes | Muhammed + Mohamad | Requests access, reports data issues |
| API contract document | Shared | Must agree before merging a change |
| Repository, branches, PR hygiene | Muhammed | Follows the workflow |

Ownership means "you are the default person to ask", not "only you may touch it".

---

## 3. Golden rules

1. **Never block the other side.** If an endpoint is not ready, ship a stub that returns realistic
   mock data, and say so. A fake endpoint today beats a real one on Friday.
2. **JSON in, JSON out — always.** No HTML error pages, no plain-text surprises.
3. **One error shape:** `{ "error": "Human readable message" }`.
4. **Honest status codes.** `201` created, `400` bad input, `401/403` auth, `404` missing, `500`
   server fault.
5. **The server is the source of truth.** Client-side validation is for user experience; the
   backend validates again and wins.
6. **Secrets stay on the server.** The Groq key and `MONGO_URI` never appear in frontend code,
   never in chat, never in Git.
7. **Ports are shared infrastructure.** Vite `3000`, Express `4000`, proxy `/api`. Do not change
   them without telling the team.
8. **Announce changes before they bite.**
9. **Test outside the browser before calling it ready.** Postman/Thunder Client, not just "it
   worked in React once".
10. **Raise blockers at stand-up, not at midnight.**

---

## 4. Changing the contract

### Non-breaking (safe, still announce)

- Adding a new endpoint.
- Adding a **new** field to a response (`progress`, `createdAt`, …).
- Accepting an **optional** field in a request.
- Adding a new allowed value.

> "Heads-up: `POST /api/projects` now also returns `progress`. Existing fields unchanged, no
> action needed."

### Breaking (coordinate first)

- Renaming or removing a field.
- Changing a field type (`completed` boolean → `"yes" | "no"`).
- Changing a route path.
- Making an optional field required.
- Changing a status code the frontend branches on.
- Changing date format.

> "Breaking: task update will take `{ name, completed }` instead of `{ text }`. I want to merge
> tomorrow morning — does that work for you?"

If a breaking change is unavoidable and urgent, **add the new field first**, migrate the frontend,
then remove the old one. Two small PRs instead of one outage.

---

## 5. Error handling contract

Backend guarantees:

- Every failure returns JSON with an `error` string.
- `400` messages are safe to show to the user ("Project name is required"). Auth field errors also
  return `"field"` (for example `"confirmPassword"`), so the frontend can place the message under the
  matching input.
- `500` messages are generic ("Internal server error"); details go to the server log, not the
  browser.
- Validation happens on the server even if the frontend already checked.

Frontend guarantees:

- Shows `error` from the response in the existing red alert box.
- Never parses stack traces or HTML.
- Treats a network failure (backend down) as its own message, e.g. "Cannot reach the server."

---

## 6. Auth — how it works

The backend side is live: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`,
`GET /api/auth/me`, bcrypt-hashed passwords and a JWT signed with `JWT_SECRET`.

- Register/login return `{ token, user }` and also set the same token as an `HttpOnly` cookie. The
  frontend can either keep the token in memory and send `Authorization: Bearer <token>`, or rely on
  the cookie, which the browser sends automatically on same-origin requests.
- `401` → session missing/expired → clear the session and redirect to login.
- `403` → authenticated but not allowed → show a message, do not log out.
- Public endpoints: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/health`.
- Projects belong to their owner; another user's project returns `404`, not `403`.
- The backend owns token creation and verification; the frontend never invents or edits claims.
- Accounts use a `username` only; no email address is collected or stored. `POST /api/auth/register`
  requires `confirmPassword` and returns `{ error, field }` when a field is invalid, so the frontend
  can show `"Passwords do not match"` directly under the confirmation field.
- Still frontend work: the Auth page and Navbar need to use `username` and `confirmPassword`
  instead of `email`. The API contract is in `api-usage.md`.

---

## 7. The AI feature

- The AI call happens **only at project creation** and only from the backend.
- The frontend shows a loading state; the request can take several seconds.
- The AI result is a *suggestion*: the user can edit/remove tasks, and **nothing is saved until
  "Save project"**.
- If the AI call fails, the frontend still allows manual tasks — the feature must degrade, not
  block. The `502` message is written to be shown to the user.
- A mock mode (`MOCK_AI=true`) returns canned tasks with the **same contract**, so the frontend can
  be built without credits. It is development-only and off by default.
- Never expose the API key or call Groq from the browser.
- Backend caps the number of returned tasks (currently 10).

---

## 8. Ports, environment and running locally

| Thing | Value |
| --- | --- |
| Frontend dev server | `http://localhost:3000` |
| Backend API | `http://localhost:4000` |
| API prefix | `/api` (proxied by Vite) |
| Env file | `backend/.env` (untracked) |
| Env template | `backend/.env.example` (tracked) |

- The backend only listens **after** MongoDB connects. If the frontend gets connection errors, check
  the backend terminal first.
- Whenever a new variable is added, update `.env.example` in the same commit and tell the team.
- Never commit `.env`, never paste keys into issues/chat. Share secrets through a password manager
  or a private channel.

---

## 9. Debugging ritual

When something does not work, go in this order:

1. **Backend terminal:** did the request arrive? What method/path? Any error?
2. **Browser Network tab:** what was sent (payload, headers)? What came back (status, body)?
3. **Compare with `api-usage.md`:** does the request match the contract?
4. **Only then** change code.

This answers "frontend or backend?" in under a minute and avoids ping-pong.

Report a bug with: what you did, expected result, actual result, the request, the response, and the
backend log line.

---

## 10. Git workflow

- `main` is always working.
- One branch per change: `feature/…`, `fix/…`, `docs/…`, `chore/…`.
- Pull requests stay small and describe **what** changed and **which endpoints** moved.
- At least one review before merging; the reviewer checks behaviour and contract, not style
  preferences.
- Commit messages in the imperative mood: `add task toggle endpoint`.
- Never commit `node_modules`, `dist` or `.env`.

### PR description template

```md
## What
Short summary of the change.

## API impact
- Added: POST /api/...
- Changed: none
- Breaking: no

## How to test
1. ...
2. ...

## Screenshots / example response
(if useful)
```

---

## 11. Definition of Done (endpoint)

An endpoint is done when:

- [ ] It works with real data, not only the happy path.
- [ ] Bad input returns `400` with a useful message.
- [ ] Missing resources return `404`.
- [ ] It was tested in Postman/Thunder Client.
- [ ] `api-usage.md` is updated.
- [ ] It is reviewed and merged.
- [ ] The frontend contact has been told it is ready.

---

## 12. Communication templates

- **Endpoint ready:** "`GET /api/projects` is live on `main`. Response shape is in
  `docs/api-usage.md`. Try it in the Network tab."
- **Stub available:** "The create form can call `POST /api/projects` now — it returns a fake
  project until the model is connected. No frontend change needed later."
- **Blocked:** "I cannot test task deletion until the Atlas connection is working. I will pick it up
  as soon as it is unblocked; meanwhile the UI can use the stub."

---

## 13. Feature kick-off checklist

Before starting anything new:

- [ ] Endpoint(s) and payloads agreed and written in `api-usage.md`.
- [ ] Owner assigned for each side.
- [ ] Stub or real endpoint available to the other side.
- [ ] Error cases listed (what should the user see?).
- [ ] Anything that affects the other side is announced in the group.
