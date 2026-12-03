# CPRG-312 Phase 3 — Secure User Profile Dashboard

This is an extension of the Phase 2 Vue / Express / MongoDB portfolio. It retains local authentication, Google OAuth, Argon2id, JWTs, RBAC, CSRF protection, portfolio CRUD and the existing Vultr/Nginx deployment. The new Dashboard edits the authenticated account's name, email and private bio. About remains the separate developer portfolio editor.

## Install and run

Use Node 24 (at least 24.12), npm, and a MongoDB Atlas test database. Allow only the required IP addresses in Atlas. Use TLS for remote database connections. Clone the existing repository:

```sh
git clone https://github.com/zhanght825/CPRG-312-A.git
cd CPRG-312-A
npm ci
npm ci --prefix server
cd server
cp .env.example .env
```

PowerShell: `Copy-Item .env.example .env`. Set DB_CONNECTION, DB_NAME (use a separate test DB initially), SESSION_SECRET and JWT_SECRET. Generate four independent random values for the two existing secrets and the two new keys (repeat the command separately for each):

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `PROFILE_ENCRYPTION_KEY` and `EMAIL_LOOKUP_KEY` to separate 64-character hex values. Store securely and back them up outside Git; changing either key without migration breaks existing records. Do not reuse keys between environments. Keep NODE_ENV=development and PORT=3002 locally.

### Upgrade an existing Phase 2 database (required)

1. Back up the database and verify restoration. Back up existing code and environment configuration separately. Stop the old application so nothing writes during migration.
2. From `server/`, with the new code, installed dependencies and correct `.env`, run `node scripts/migrate-phase3.js`. This preflights normalized emails, removes the old unique plaintext email index, replaces account emails and bios with ciphertext, builds a unique HMAC lookup index, removes redundant email copies from notes, and clears sessions and refresh tokens. Users must sign in again. The script can be rerun with the same keys after an interrupted migration; do not restart the application until it finishes successfully. A clean new database can also run this command.
3. Confirm records contain emailEncrypted, bioEncrypted, emailLookup and no plaintext email/bio. Do not expose real data in screenshots. If migration fails, stop and investigate or restore the backup and old code; Phase 2 cannot read migrated records. Backups retain historical plaintext and must be protected and eventually retired under your retention policy.

### Local run

Terminal 1, in `server/`: `npm run dev`.
Terminal 2, in project root: `npm run dev`.
Open `http://localhost:5173/cprg-312/`. Local HTTP is for development only. Register a test user, sign in, select Dashboard, update the three fields, reload and sign out. For Google login, configure the client ID, secret and exact authorized callback URL. The existing production callback is `https://huitaoz.top/cprg-312/api/auth/google/callback`; use separate OAuth credentials/callback for local testing if needed.

### Deployment to Vultr

The original workflow deploys master to `/var/www/html/cprg-312/` and `/opt/cprg-312/server/`; the service is `cprg312-api.service`. Do not push to master until a staging test passes and the migration is prepared. On Vultr, use the existing service account/permissions and Node installation. Stop the service, back up the DB, stage the new server code without overwriting `.env`, install dependencies and add both independent keys to `/opt/cprg-312/server/.env`. From that directory run the migration using the same account and Node executable as the service (`PATH=/opt/node24/bin:$PATH node scripts/migrate-phase3.js` if applicable). After success deploy matching frontend/backend and restart the service. Keep Nginx HTTPS and forwarding `X-Forwarded-Proto $scheme` as in `deploy/nginx-location.conf`; only loopback is trusted. Production API requests without HTTPS are rejected. Check service status, HTTPS and the Dashboard; CI may block deployment if an audit fails. Keep `.env` out of Git and logs.

Troubleshooting: invalid keys must be exactly 64 hex characters; never regenerate keys after encrypting data. Connection failure: verify Atlas network rules, URI, DB name, permissions and DNS. HTTP 400 on production: check Nginx forwarded protocol. 403: obtain a fresh CSRF token in the same session. 401: sign in again. 409: the email or username is already in use. Build failures: confirm Node version and lockfiles. Migration errors: do not deploy until resolved.

## Input validation and sanitization

`server/src/utils/profileValidation.js` uses strict type checks, exact field allowlisting, trimming, Unicode NFC normalization, bounded lengths and regular expressions. No new validation package is required. The name must have at least three letters and at most 50 UTF-16 code units; spaces between words are allowed, digits and markup rejected. Email accepts common ASCII mailbox formats, checks length, domain labels and consecutive dots, and is normalized to lowercase. It validates format, not ownership. Bio allows up to 500 UTF-16 code units, letters, numbers, whitespace (space/newline) and basic punctuation `. , ! ? -`; markup, ampersands, quotes, and other special characters are rejected. Empty bio is allowed. Invalid values return HTTP 400 rather than being silently modified. Arrays, objects, MongoDB operators and extra fields (role, owner, id) are rejected. A fixed `$set` and authenticated user ID prevent query injection and mass assignment. SQL is not used; the relevant database threat is NoSQL injection. Validation is not a substitute for safe query construction.

## Output encoding

Vue text interpolation (`{{ user.name }}`), `v-model` and text bindings render data as text, not markup. For example a literal `<script>alert(1)</script>` would appear as text when interpolated, not execute. The account validator also rejects it. Do not use `v-html`, `innerHTML` or concatenate HTML. Vue attribute escaping alone does not validate URL schemes; `safeUrl` restricts existing portfolio links to HTTP(S). JSON responses use Express serialization and no-store caching; only selected public account fields are returned. Do not pre-encode data before encryption/storage, which would cause double encoding.

## Encryption and authentication

`profileCrypto.js` uses Node crypto AES-256-GCM with a 32-byte key, fresh 12-byte random IV per encryption, 16-byte authentication tag and field-specific additional authenticated data. Storage format: `v1:iv:tag:ciphertext` (hex). Tampering or using the wrong field/key fails authentication. HMAC-SHA-256 with a separate key produces a deterministic lookup for normalized email. The unique index supports login and duplicate detection without plaintext emails. HMAC reveals equality and is not encryption; protecting both keys matters. Emails and private dashboard bios are encrypted at rest; the separate Phase 2 portfolio biography is non-sensitive portfolio content and is not part of this encryption feature. Passwords remain Argon2id hashes, not reversible encryption. HTTPS protects client-to-Nginx transit, and Atlas TLS protects remote database transport. Nginx forwards to Express over loopback HTTP. The API decrypts only the current user's account response. Names are stored as text. No full-database encryption claim is made.

The update route uses authenticated user ID, not a client-supplied ID. Login regenerates the session; access JWTs and rotating refresh tokens are bound to the server-side session. Logout removes refresh tokens for that session, destroys it and clears cookies. Old JWTs cannot authenticate without the original active session. Cookies are HttpOnly, SameSite=Lax and Secure in production; mutating API calls require a matching CSRF token. JWT access lifetime defaults to 15 minutes and session lifetime to seven days; refresh also requires the live session. Google accounts are identified by Google ID; there is no implicit linking to existing local accounts. Editing email changes the local login identifier. This classroom implementation does not verify ownership of a new email or implement reauthentication for email changes; add both before public production use. A compromised session could otherwise change the login identifier, and an unverified email can prevent legitimate enrollment.

## Dependency management

Both package.json and package-lock.json are version-controlled. `npm ci` installs locked versions. Run `npm audit` at root and `npm audit --prefix server`. Review advisories and release notes, update with `npm update` or targeted installs, regenerate the appropriate lockfile and rerun tests/build/audits. Avoid `npm audit fix --force` without reviewing breaking changes. `.github/workflows/security.yml` runs installation, build, tests and both audits on push, PR and weekly. `.github/dependabot.yml` opens weekly update PRs for both npm projects and Actions; review and merge after checks (not automatic merging). The master deployment workflow also checks tests and audits before SSH deployment. Enable required checks and Dependabot security updates in repository settings if permitted. Automation finds known vulnerabilities sooner but cannot prove absence of vulnerabilities; updates may break compatibility or introduce supply-chain risk.

## Tests and reflection checkpoints

Run `npm test --prefix server` (Node test runner). See `docs/phase3/TESTING.md` for live API, XSS, NoSQL injection, ownership, session and storage checks. Actual unit-test results are in `docs/phase3/LOCAL-TEST-RESULTS.txt`. The authoring environment could not reach npm registry; build, dependency audits, Atlas migration, OAuth and end-to-end tests still require execution in your environment. Do not claim these passed until verified.

## Lessons learned (reflection draft — verify against your own implementation experience)

- Input validation is necessary for rejecting unexpected object types, XSS strings and query operators. Output encoding is a separate defense because stored legacy values may still contain markup.
- A random IV makes identical emails produce different ciphertext, so direct ciphertext equality cannot implement login. A separate keyed HMAC index solves lookup while preserving encrypted storage. Migration and key backup are essential.
- Outdated libraries can expose known vulnerabilities. CI and Dependabot reduce manual work, but review release notes and test before merging.
- The most complex areas are session revocation and encrypted email migration. Unit tests can verify cryptography and validation; integration tests with a disposable MongoDB database and browser automation (for example Playwright), OWASP ZAP against an authorized test instance, and regression tests for SSO can extend coverage.

## References and attribution

- Node.js Crypto documentation: https://nodejs.org/api/crypto.html
- Vue security guidance: https://vuejs.org/guide/best-practices/security.html
- OWASP Input Validation: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- OWASP XSS Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP NoSQL Security: https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html
- npm audit: https://docs.npmjs.com/cli/commands/npm-audit
- Dependabot: https://docs.github.com/en/code-security/dependabot
- Phase 2 source: existing group project, commit ae9ff1673537ec526da13fb71d80314d61e756df.
- Phase 3 draft implementation and documentation prepared with ChatGPT assistance; review, test, and disclose use according to course rules. Add any additional sources you actually used. Previous Phase 2 documentation is retained in README-PHASE2.md for historical reference.
