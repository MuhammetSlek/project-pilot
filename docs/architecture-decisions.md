# Architecture Decisions

A temporary supporting document to complement our existing project documentation and keep track of architectural decisions and proposals.

## Authentication — Token Storage

**12 December 2026 — Christine**

I chose to store the user and JWT in memory rather than in localStorage for security reasons and to keep the existing backend unchanged.

This means users need to log in again after refreshing the page.

**Implementation:**
- `frontend/src/context/AuthProvider.jsx`
- `frontend/src/services/api.js`

In my Timeline project, I used HttpOnly cookies instead. We could consider this approach as an improvement to the user experience, allowing users to stay logged in when refreshing the page.

[My Timeline authentication implementation](https://github.com/stinie/the-timeline/blob/react-frontend/controllers/api/authController.js)


**14 December 2026 — Next step**

We have agreed to move towards HttpOnly cookie authentication. The backend sets the cookie, and the frontend uses `/api/auth/me` to restore the session after a page refresh.

The backend implementation is available in PR #3.