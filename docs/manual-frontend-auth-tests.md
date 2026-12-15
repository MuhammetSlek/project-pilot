# ProjectPilot — Manual Frontend Authentication & Authorization Tests

**Date:** 12 December 2026  
**Tested by:** Christine Fürst  
**Branch:** `feature/authentication`  
**Environment:** Local development  
**Test method:** Manual testing using the browser, Postman and MongoDB Atlas
**Scope:** Manual testing of frontend functionality.

## 1. Registration

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| REG-01 | Register with valid credentials via Postman | User created in MongoDB; HTTP 201 returned | ✅ Pass |
| REG-02 | Register with valid credentials via frontend | Success message displayed; login form presented | ✅ Pass |
| REG-03 | Register with an existing email | Duplicate account error displayed | ✅ Pass |
| REG-04 | Register with an invalid email format | Registration rejected | ✅ Pass |
| REG-05 | Register with a password shorter than 8 characters | Registration rejected | ✅ Pass |
| REG-06 | Register with an empty required field | Required field validation displayed | ✅ Pass |

## 2. Login

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| LOG-01 | Valid email and password | Redirect to My Projects | ✅ Pass |
| LOG-02 | Unknown email | Invalid email or password | ✅ Pass |
| LOG-03 | Incorrect password | Invalid email or password | ✅ Pass |
| LOG-04 | Incorrect email and password | Invalid email or password | ✅ Pass |
| LOG-05 | Empty password | Browser validation displayed | ✅ Pass |
| LOG-06 | Empty email | Browser validation displayed | ✅ Pass |
| LOG-07 | Authenticated user | User's email and Logout displayed in Navbar | ✅ Pass |

## 3. Logout and session management

With our current in-memory authentication approach, refreshing
the page clears the authentication state and redirects the user
to `/auth`. This is expected behaviour.

See [Architecture Decisions](architecture-decisions.md).


| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| SES-01 | Click Logout | Redirect to `/auth` | ✅ Pass |
| SES-02 | Inspect Navbar after logout | Login visible; protected navigation hidden | ✅ Pass |
| SES-03 | Refresh while authenticated | Authentication cleared; redirect to `/auth` | ✅ Pass |
| SES-04 | Visit `/auth` while authenticated | Redirect to My Projects | ✅ Pass |

## 4. Protected routes

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| RTE-01 | Access `/` while unauthenticated | Redirect to `/auth` | ✅ Pass |
| RTE-02 | Access `/projects/new` while unauthenticated | Redirect to `/auth` | ✅ Pass |
| RTE-03 | Access `/projects/:id` while unauthenticated | Redirect to `/auth` | ✅ Pass |

## 5. Authorization and data isolation

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| AUT-01 | View own projects | Own projects displayed | ✅ Pass |
| AUT-02 | Log in as another user | Previous user's projects not displayed | ✅ Pass |
| AUT-03 | Directly access another user's project URL | Access denied | ✅ Pass |

## 6. Inline project editing

**Date:** 15 December 2026

Editing is intentionally limited to the project name to keep the scope simple.

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| EDT-01 | Edit and save name | Name updated in both project views | ✅ Pass |
| EDT-02 | Cancel editing | Original name retained | ✅ Pass |
| EDT-03 | Save empty name | Required field validation | ✅ Pass |
| EDT-04 | Remove cookie before editing | Editor blocked; redirect to `/auth` | ✅ Pass |
| EDT-05 | Remove cookie before saving | Update rejected; redirect to `/auth` | ✅ Pass |

**Note:** Network failure testing is outside the scope of this test section.

## 7. Inline project deletion confirmation

**Date:** 15 December 2026

Both project views reuse the same deletion confirmation component.

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| DEL-01 | Click Delete in My Projects | Inline confirmation displayed | ✅ Pass |
| DEL-02 | Click Delete in Project Details | Inline confirmation displayed | ✅ Pass |
| DEL-03 | Confirm project deletion | Project removed | ✅ Pass |
| DEL-04 | Cancel deletion | Project retained | ✅ Pass |
| DEL-05 | Remove cookie before confirmation | Confirmation blocked; redirect to `/auth` | ✅ Pass |

**Note:** Individual task deletion and network failure testing are outside the scope of this test section.

## 8. Inline logout error handling

**Date:** 15 December 2026

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| LGT-01 | Click Logout | Redirect to `/auth` | ✅ Pass |

**Note:** Logout failure simulation is outside the scope of manual testing. Inline error handling has not been manually verified.

## 9. Protected 404 page

**Date:** 15 December 2026

Tested using the non-existent route `/banana`.

| ID | Test scenario | Expected result | Status |
|---|---|---|---|
| 404-01 | Visit `/banana` while logged in | 404 page displayed | ✅ Pass |
| 404-02 | Visit `/banana` while logged out | Redirect to `/auth` | ✅ Pass |
| 404-03 | Log in after redirection | Return to `/banana`; 404 page displayed | ✅ Pass |

The existing authentication and login redirect behaviour is preserved.