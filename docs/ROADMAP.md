# Shihtzu Factory: roadmap

The master list of known defects, gaps and pending proofs, created 2026-11-14 on the first findings (DEV_PROCESS §6.4). One writer at a time (§6.3).

| ID | Finding | Where | Home | Status |
|---|---|---|---|---|
| R-1 | The verification status line reads "Checking your browser…" while Turnstile shows its interactive "Verify you are human" checkbox, so the text doesn't say what to do. Fix: use Turnstile's `before-interactive-callback` to show "Please tick the box to verify." | `contact-form.js` | this roadmap | open (LOW, UX) |
| R-2 | Live proof is still pending for three things: a real human token passes server verification, replaying that token is rejected, and a token older than 300 s is rejected. Automated live checks passed (no, forged, oversized and malformed tokens all get 403). The human-token check (`live-token-check.js`, sends no email) has not been reported back. | API Worker `shihtzu-factory-admin-api` | this roadmap | open (UNVERIFIED) |
| R-3 | The API Worker's source is not in version control. The deployed bundle in Cloudflare is the only authoritative copy; a local staging copy exists but nothing ties it to what is live. So a change made outside that staging folder (for example in the dashboard) means re-pulling the source from the live bundle first. | Worker `shihtzu-factory-admin-api` | this roadmap | open |
| R-4 | Worker request logs are disabled, so there is no baseline for inquiry spam before or after Turnstile. "Spam reduced" stays a hypothesis until there is data. | Worker observability | this roadmap | open |
| R-5 | After today's Durable Object migration, Cloudflare blocks `wrangler rollback` to versions from before the CAPTCHA change. The prepared fallback restores the pre-CAPTCHA behaviour, so it **removes** server-side verification. It has been dry-run only and never exercised, so recovery readiness is UNVERIFIED. The procedure lives in the private deployment runbook. | Worker deploys | this roadmap | open (UNVERIFIED) |
