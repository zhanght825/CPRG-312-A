# Phase 3 manual security test checklist

Use your own staging/test database and test accounts only. Expected results below are not actual live results. Record actual status, date and evidence after running.

## Postman setup

Local base `http://127.0.0.1:3002/api` or production `https://huitaoz.top/cprg-312/api`. Keep cookies in one cookie jar. GET `/auth/csrf`, copy csrfToken, then POST `/auth/login` with JSON email/password and `x-csrf-token`. Copy the NEW csrfToken returned at login. All PUT/POST requests require it. Use Content-Type application/json for JSON bodies.

| Test | Request / action | Expected |
|---|---|---|
| Logged out | GET /profile | 401 |
| Read current user | GET /profile after login | 200, own profile only |
| Valid update | PUT /profile with name Alice Smith, email alice@example.com, bio I build websites. | 200, saved fields |
| Persistence | Reload dashboard and sign in with updated email | New values persist, old email cannot log in |
| XSS | PUT profile with bio `<script>alert(1)</script>` | 400, no execution or storage |
| XSS attribute | Bio `<img src=x onerror=alert(1)>` | 400 |
| SQL-like input | Bio `' OR 1=1 --` | 400 (SQL not used) |
| NoSQL operator | Email value `{"$ne":null}` instead of a string | 400 |
| NoSQL login | POST /auth/login with email object `{"$ne":null}`, password test | 400 |
| Mass assignment | Add `role: "admin"` or `id: "other-user-id"` to valid body | 400 |
| Boundary | Name 2/51 letters; bio 501 characters; invalid email | 400 |
| CSRF | PUT /profile without token or with invalid token | 403 |
| Duplicate | Update email to another test account's email | 409 |
| Ownership | Login in a second browser/account; update only its profile | First account unchanged |
| Stored values | Atlas users document | emailEncrypted, bioEncrypted, emailLookup; no plaintext email/bio |
| Random IV | Save identical values twice; inspect ciphertext | Different ciphertext, same emailLookup |
| Logout | POST /auth/logout, GET /profile | 200 then 401 |
| Token replay | In own test only, replay old access cookie with old session cookie after logout | 401 |
| SSO | Google login on configured test instance | Correct account; update profile; logout |
| RBAC | Regular user GET /admin | 403 |
| HTTPS | Browser network/security panel | HTTPS, secure cookie attributes in production |

Output encoding demonstration: Vue interpolation renders untrusted text literally. For a test-only browser/devtools demonstration, render a fixture in a local Vue text binding; do not bypass validation in the production API. For existing portfolio links, unsafe schemes are not rendered by safeUrl. Check for no `v-html`/innerHTML in application views.
