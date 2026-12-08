# Security Policy

## Supported versions

Security fixes are applied to the latest release on the `main` branch.

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |

## Reporting a vulnerability

Please do not open a public issue, discussion or pull request for security problems.

Report vulnerabilities through GitHub's private reporting: open the repository's **Security** tab, choose **Report a vulnerability**, and include:

- the affected route, page or component, and the version or commit;
- step-by-step reproduction instructions or a proof of concept;
- the impact you observed (data exposure, privilege escalation, cost abuse, and so on).

You can expect an acknowledgement within 7 days. Once the report is confirmed, a fix and a coordinated disclosure date will be agreed with you. Credit is given in the release notes unless you prefer to stay anonymous.

## Scope

In scope: code in this repository, including route handlers, authentication and authorisation logic, payment calculations, and the default configuration.

Out of scope: vulnerabilities in third-party services (OpenAI, Resend, Pusher, Razorpay) or in dependencies that are already publicly disclosed. Please report those upstream, although an issue asking us to upgrade is welcome.

## Hardening notes for operators

- Generate a long random `NEXTAUTH_SECRET` and keep every `.env` file out of version control.
- Leave `ADMIN_CODE` empty unless you need admin self-registration, and rotate it after use.
- `NEXT_PUBLIC_ADMIN_SECRET_KEY` is visible in client JavaScript and is not a secret.
- Configure `RESEND_API_KEY` in production; without it, the email verification and password reset endpoints are disabled.
- Do not run `npm run db:seed` against a production database. The seed creates accounts with a shared demo password.
- Put the deployment behind HTTPS, and add rate limiting at the edge for `/api/auth/*` and `/api/public/tts`.
- CVs and interview answers are personal data. Define a retention policy, and restrict database and backup access accordingly.
