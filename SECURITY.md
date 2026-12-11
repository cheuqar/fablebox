# Security Policy

## Threat Model & Design Principles

FableBox is designed primarily for **trusted home LAN networks** (running on a family Mac/PC/NAS and accessed by TVs and phones on the same Wi-Fi):

- **Whitelist Enforcement**: `/api/tv/videos/{youtube_id}/stream` strictly checks `status == "approved"` (`403 Forbidden`) and checks Screen-Time / Bedtime limits (`423 Locked`) before resolving any stream.
- **Parent PIN Protection**: All `/api/admin/*` endpoints require the `X-Admin-Pin` header checked via constant-time `hmac.compare_digest` with per-IP failed-attempt rate limiting (`429 Too Many Requests` after 15 failures in 60s).
- **Default Credentials**: Always change `ADMIN_PIN=1234` in `backend/.env` before exposing the admin dashboard beyond a private home network.

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `3.x` | Yes |
| `< 3.0` | No |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.
Instead, use GitHub's **Private Vulnerability Reporting** ("Security" tab → "Report a vulnerability") on the repository, including steps to reproduce and potential impact. We will acknowledge reports within 72 hours.
