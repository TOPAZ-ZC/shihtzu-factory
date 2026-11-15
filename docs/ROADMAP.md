# Shihtzu Factory: roadmap

The master list of known defects, gaps and pending proofs, created 2026-11-14 on the first findings (DEV_PROCESS §6.4). One writer at a time (§6.3).

| ID | Finding | Where | Home | Status |
|---|---|---|---|---|
| R-1 | The verification status line reads "Checking your browser…" while Turnstile shows its interactive "Verify you are human" checkbox, so the text doesn't say what to do. Fix: use Turnstile's `before-interactive-callback` to show "Please tick the box to verify." | `contact-form.js` | this roadmap | open (LOW, UX) |
| R-2 | Live proof is still pending for three things: a real human token passes server verification, replaying that token is rejected, and a token older than 300 s is rejected. Automated live checks passed (no, forged, oversized and malformed tokens all get 403). The human-token check (`live-token-check.js`, sends no email) has not been reported back. | API Worker `shihtzu-factory-admin-api` | this roadmap | open (UNVERIFIED) |
| R-3 | The API Worker's source exists only in Cloudflare (dashboard-deployed bundle) and in a local staging folder, not in version control. Each change has to reconstruct the source from the live bundle. | Worker `shihtzu-factory-admin-api` | this roadmap | open |
| R-4 | Worker request logs are disabled, so there is no baseline for inquiry spam before or after Turnstile. "Spam reduced" stays a hypothesis until there is data. | Worker observability | this roadmap | open |
| R-5 | After the Durable Object migration (`v1-contact-token-ledger`), Cloudflare blocks `wrangler rollback` to versions before 428d4358. The rollback is a forward deploy of the prepared bundle (live a85ea80c code plus the unused ledger class). | Worker deploys | this roadmap | open (operational note) |
