# Kanan Pandit — Professional Portfolio

Personal website showcasing AI/ML engineering experience, education, projects and technical skills.

**Live website:** [kananpanditportfolio.netlify.app](https://kananpanditportfolio.netlify.app/)

## Overview

- Professional experience, skills, education and project case studies
- Downloadable resume and professional contact information
- KAI portfolio assistant
- Static HTML/CSS frontend with JavaScript and Netlify configuration

## Repository map

| Path | Purpose |
|---|---|
| `index.html` | Homepage |
| `projects.html`, `case-studies.html` | Project showcase |
| `experience.html`, `skills.html`, `education.html` | Professional profile |
| `chatbot/` | Assistant assets and implementation |
| `scripts/` | Assistant tooling and tests |
| `netlify.toml` | Deployment configuration |

## Local development and tests

Open the static site using a local HTTP server, for example `python -m http.server 8000`. Some assistant and contact features may require additional backend configuration.

For the Node-based assistant tooling:

```sh
npm install
npm run test:kai
```

Browser test command: `npm run test:kai:browser`. See package.json and the existing project configuration for prerequisites. These commands are documented, not independently executed in this documentation update.

## Business enquiry setup (Phase 2)

The Business page uses a dedicated Netlify function at `/api/business-enquiry`. The existing Contact page is unchanged. The new form has no enquiry database or public message-list endpoint. It sends the submitted details as a plain-text email through Resend, with a fixed configured recipient and the visitor's validated email as reply-to. It does not send automated emails to visitors.

Before enabling live delivery, configure these server-side environment variables in Netlify, including the appropriate branch/deploy context:
- `BUSINESS_RESEND_API_KEY` — a Resend sending API key.
- `BUSINESS_EMAIL_FROM` — authorized sender address (use a verified sending domain for production; Resend's test sender is limited to your account email).
- `BUSINESS_EMAIL_TO` — the portfolio owner's receiving address, e.g. `kananpandit02@gmail.com`.

Never put the API key in HTML, client JS, or a committed .env file. The function returns an error, not a success reference, when credentials are missing or email provider acceptance cannot be confirmed. A confirmed provider acceptance is not a guarantee of inbox delivery. Unchanged retries reuse an idempotency key for the provider's 24-hour window; submissions are not persisted by the site's application. The email provider and recipient mailbox retain messages according to their settings.

The function enforces same-origin JSON POSTs, payload size bounds, field allowlists, consent, a bot honeypot, and Netlify's per-IP/domain rate-limit configuration (5 requests per 60 seconds). Deployment must verify the actual Netlify rate-limit behavior. No personal details are logged by this function.

Run `npm run test:business` for isolated server tests with a fake email provider; no real messages are sent. For an end-to-end check, deploy a branch preview with the variables above and send a clearly labeled test enquiry to the owner's mailbox. Confirm both receipt and the matching reference before releasing to main. Direct email is provided as a fallback.

## Contact

[LinkedIn](https://www.linkedin.com/in/kananpandit02/) · [GitHub](https://github.com/kananpandit02)

This is a personal portfolio; no rights to third-party assets or employer intellectual property are granted by this README.
