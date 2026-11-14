# Security & Compliance Architecture

## 1. SSRF Protection (`src/lib/security/ssrf.ts`)
Before any server-side network request or Playwright browser navigation:
- **Allowed Protocols:** Only `http:` and `https:`. All other protocols (`file:`, `ftp:`, `gopher:`) are blocked.
- **Blocked IP Ranges:**
  - Loopback (`127.0.0.0/8`, `::1`)
  - Private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
  - Cloud Metadata endpoints (`169.254.169.254` for AWS, GCP, Azure)
  - Carrier-grade NAT (`100.64.0.0/10`)
  - Link-local and Unique local IPv6 (`fe80::/10`, `fc00::/7`)
- **DNS Resolution:** Hostnames are resolved via Node DNS promises and every returned address is validated against reserved ranges before navigation.

## 2. Authentication & Session Management
- **Password Hashing:** Passwords hashed using `bcryptjs` with salt work factor 10.
- **Session Tokens:** Stateless cryptographically signed tokens (`HMAC-SHA256`) stored in `httpOnly`, `sameSite: lax` cookies (`urumsima_session`).
- **Initial Setup:** Admin setup page `/setup` is automatically sealed once an initial admin user is created.

## 3. Secret Redaction & Log Hygiene
- `src/lib/logger/index.ts` automatically redacts keys matching passwords, tokens, API keys, cookies, and Google AI Studio keys (`AIza***[REDACTED]`).
- Secrets (`GEMINI_API_KEY`, `AUTH_SECRET`) are never prefixed with `NEXT_PUBLIC_` and never transmitted to client bundles.

## 4. Outreach Compliance & Suppression
- **No Automatic Sending:** The platform only drafts messages. No automated email or contact form submission exists.
- **Suppression Enforcement:** If `isDoNotContact` is true or status is `DO_NOT_CONTACT`, the backend rejects draft generation with `SUPPRESSION_BLOCKED`.

