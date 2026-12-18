# Findings log

| # | Scan | Tool | Finding | Severity | Why it matters | Fix (commit link) | Re-scan result |
|---|------|------|---------|----------|----------------|-------------------|----------------|
| 1 | Secrets | gitleaks | Hard-coded API key in `app/server.js` line 10 (rule `generic-api-key`), also present in git history | High (if real) | Anyone who can read the repo could use the key, and deleting the line does not remove it from history | fix 499a0f4 | gitleaks still flags the old commit, so I added its fingerprint to .gitleaksignore. A real key would have been rotated first. |
| 2 | SAST | Semgrep | SQL injection: `db.query` built by string concatenation (custom rule `demo-sqli-string-concat`, `app/server.js` line 24) | High | Attacker-controlled `name` changes the query and can read other rows; fix with a parameterised query | a4c04ed/393bdfc and b634717 | Semgrep no longer reports them. |
| 2b | SAST | Semgrep | Reflected XSS: user input written into HTML (`raw-html-format` and `direct-response-write`, `app/server.js` line 19; two rules, one issue) | High | A crafted link runs script in the victim's browser; escape or sanitise output | a4c04ed/393bdfc and b634717 | Semgrep no longer reports them. |
| 2c | SAST | Semgrep | Container would run as root: no `USER` in `app/Dockerfile` line 8 (`missing-user`) | Medium | A compromised process has root inside the container; use a non-root user | fix 825f3c7 | Semgrep reports 0 findings. |
| 3 | SCA | npm audit | lodash 4.17.15 (affected: <=4.17.23): command injection, prototype pollution, ReDoS; app uses `_.merge` in `/settings` | High | Attacker JSON merged into an object can alter app behaviour (prototype pollution); upgrade lodash | fix 66e5131 | npm audit: 0 vulnerabilities. |
| 3b | SCA | npm audit | express 4.17.1 and its dependencies (body-parser, qs, path-to-regexp, cookie, send): DoS, ReDoS, XSS in `send` | High | Crafted requests can exhaust the service; upgrade express | fix 66e5131 (express@latest) | npm audit: 0 vulnerabilities. |
| 4 | Container | Trivy | demo-app:local (node:16 on Debian 10): 422 HIGH/CRITICAL before (405 HIGH, 17 CRITICAL; 376 in Debian OS packages, 46 in Node.js packages) | High | Old, end-of-life base image plus runs as root; rebuild on a current slim image as non-root | fix 825f3c7 (node:22-alpine, non-root, npm ci --omit=dev) | 42 after (41 HIGH, 1 CRITICAL): 7 Alpine, 35 in the npm bundled with the base image; 0 in app/node_modules. |
| 5 | K8s manifest | Trivy config | k8s/insecure-example: 20 misconfigurations (4 high); k8s/hardened: 4 (0 high) | None | Keep non-root, no privileged, drop all capabilities | n/a | Down from 20 to 4; remaining are low/medium (default namespace, runAsUser/runAsGroup, placeholder registry). |
| 6 | DAST | ZAP | Weak or missing headers: CSP without fallback directive (medium); Permissions-Policy not set and X-Powered-By leaks Express (low) | Medium | Missing headers weaken browser protections against XSS and clickjacking; X-Powered-By tells attackers the stack | not fixed today | Unchanged after fixes: 4 warnings, 0 failed, 64 passed. Planned fix: helmet / disable x-powered-by. Note: ZAP only reached 3 URLs (all 404), so /hello and /user were not tested. |

If this were a real key: rotate it first, meaning revoke it at the provider and issue a new one, because it's already public in the repo and its history. Then check the provider's logs for misuse, move the key to an environment variable or secret store, optionally rewrite git history, and prevent a repeat with a gitleaks gate in the pipeline plus .env in .gitignore.

SQL injection: a true positive in the code pattern. In this demo the db object is a stub and doesn't actually run SQL, so it isn't exploitable here. With a real database it would be.
XSS: a true positive.
Low value: direct-response-write is the same issue as raw-html-format, flagged a second time, so it adds noise and not a new finding. That's the one to name as low value.
Dockerfile missing-user: a true positive, but it's a container hardening issue, which Day 28 covers.

## Problems I hit and how I solved them
(pipeline agent, permissions, tool versions, false positives... write these down — interviewers love them)

git switch main was blocked by an uncommitted comment edit, fixed with git stash and then git stash pop on a new branch; I was stuck in the git pager (the ":" prompt) until I pressed q; I committed the SQL stub fix twice (the squash-merge tidied it); express@latest needs a newer Node than node:16, so the hardened node:22 image was needed.
