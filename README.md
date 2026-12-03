# CPRG-312 Phase 3 - Secure User Profile Dashboard

## Project Overview

This project is based on our Phase 2 project.
In Phase 3, we added a user dashboard where users
can update their name, email and bio.

We also improved the security of the application.

## Technologies

- Vue.js
- Node.js and Express
- MongoDB
- Nginx
- GitHub Actions

## How to Run

Install the dependencies:

```bash
npm ci
npm ci --prefix server
```

Create a `.env` file in the server folder based on
`.env.example` and configure the database and secret keys.

If using the Phase 2 database, run the migration first:

```bash
cd server
node scripts/migrate-phase3.js
```

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
npm run dev
```

Local website:
http://localhost:5173/cprg-312/

Live website:
https://huitaoz.top/cprg-312/

## Input Validation

We added input validation to the user dashboard.

- Name: letters and spaces, maximum 50 characters.
- Email: must be a valid email format.
- Bio: maximum 500 characters.
- Invalid input and dangerous characters are rejected.
- Users can only update their own profiles.

This helps prevent XSS and NoSQL injection attacks.

## Output Encoding

We use Vue text interpolation to display user information.

Vue displays user input as plain text instead of HTML.
We avoid using `v-html` and `innerHTML` for user input.

This helps prevent XSS attacks.

## Data Encryption

We use AES-256-GCM to encrypt user emails and private bios
before saving them to MongoDB.

We also use HMAC-SHA-256 for email lookup.

Passwords are hashed using Argon2id.

HTTPS is used to protect data during transmission.

Secret keys are stored in the `.env` file and are not
uploaded to GitHub.

## Authentication

We kept the authentication features from Phase 2:

- Local login and Google OAuth
- JWT authentication
- Role-based access control (RBAC)
- CSRF protection
- Session management

## Dependency Management

We use npm to check and update our dependencies.

```bash
npm audit
npm audit --prefix server
```

We also use GitHub Actions and Dependabot to check
dependencies and find security vulnerabilities.

## Testing

Run the backend tests:

```bash
npm test --prefix server
```

The main testing areas are:

- Valid and invalid user input
- XSS attacks
- NoSQL injection
- Data encryption
- User authentication
- Unauthorized profile access
- Dependency vulnerabilities

## What We Learned

In this project, we learned how to validate user input
and prevent XSS attacks.

We also learned how to encrypt sensitive data before
saving it to the database.

Managing dependencies is also important because old
packages may have security vulnerabilities.

In the future, we can improve email verification
and add more automated security tests.

## AI Assistance

ChatGPT was used to help with code development,
debugging and documentation.