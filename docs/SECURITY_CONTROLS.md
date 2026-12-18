# StudyHub security controls

## Sessions and host handoff

Website and Portal sessions use separate host-only cookies (`HttpOnly`, `SameSite=Lax`; `Secure` in production). Authentication regenerates the session ID. Logout destroys the local session and revokes its shared session family and remembered-device tokens. The other host's browser cookie cannot be remotely erased, but its next request is rejected after the shared family revocation. This cross-host revocation depends on both surfaces using the same database.

Website-to-Portal handoff uses a random 256-bit, 60-second authorization code. Only its SHA-256 hash is stored. The record is bound to the exact configured Portal origin and the `studyhub-portal` client ID, and the consume endpoint requires the configured Website `Origin`, Portal host, active session family, active account, current role, and role-compatible path. Consumption is atomic and single-use; the resulting Portal session ID is newly generated. The code is posted in a form body, never placed in a URL. The handoff response keeps `strict-origin-when-cross-origin`; suppressing the referrer entirely made browsers serialize the cross-host form's `Origin` as `null`. Cross-origin referrers disclose only the Website origin, not its path or query. Google OAuth separately validates a cookie-bound, server-stored, one-use state.

## Request protections

All state-changing application routes require a session CSRF token. EJS forms send `_csrf`; fetch clients may use `X-CSRF-Token`. The cross-host handoff exchange is the narrow protocol exception: it requires the exact configured Website origin and a bound one-use code.

Authentication, reset, verification, Google OAuth, and handoff endpoints use per-process in-memory rate limits. These limits reduce bursts on one application process; they are not shared across multiple workers or hosts and are not a substitute for an edge/WAF limit. The current deployment must account for this limitation if it runs multiple independent processes.

The `NODE_ENV=test` application uses higher per-policy ceilings so a full multi-viewport browser run does not exhaust one shared loopback IP bucket; the limiter's unit tests exercise the production defaults. Never deploy the app with `NODE_ENV=test`.

## Browser policy

Responses include a nonce-based `script-src` Content Security Policy with no `unsafe-eval` or script `unsafe-inline`, `frame-ancestors 'none'`, and restrictive resource/form directives. `Referrer-Policy` is `strict-origin-when-cross-origin` so the cross-host handoff retains a verifiable browser `Origin` while limiting the cross-origin referrer to its origin. `style-src 'unsafe-inline'` remains necessary because existing EJS pages, including the Design System showcase, use inline `style` attributes. HSTS is sent only when the app is in production and the request is recognized as HTTPS. Proxy trust is limited to loopback; production host routing rejects unconfigured hosts.

## Boundaries

Role checks and resource ownership are enforced server-side. Production registration remains subject to its existing disabled/legal-publication gate. Google OAuth and SMTP behavior still depends on owner-provided configuration; no external credentials are embedded or inferred here.
