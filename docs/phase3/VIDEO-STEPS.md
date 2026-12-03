# Demonstration video (suggested 3–5 minutes)

1. Open the HTTPS website and sign in with a test account (local or Google).
2. Click Dashboard. Show welcome name, email, bio and Logout.
3. Update all three fields and click Save changes. Reload to prove persistence.
4. Open MongoDB Atlas test database / users. Show emailEncrypted, bioEncrypted and emailLookup, no plaintext fields. Hide credentials, passwords, hashes and tokens.
5. Attempt an XSS bio and show rejection. In Postman, attempt a NoSQL object in the email field and show 400; demonstrate missing CSRF header returns 403.
6. Show the production cookie attributes (HttpOnly, Secure, SameSite) without revealing token values. Logout and show GET /api/profile returns 401.
7. Show the actual npm test/audit output and GitHub Actions security checks, and Dependabot configuration. Do not present unexecuted checks as passed.
8. Upload video to Brightspace and include GitHub code link. Click Submit.
