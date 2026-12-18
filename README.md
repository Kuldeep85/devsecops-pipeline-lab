# DevSecOps Pipeline Lab: security gates in Azure DevOps and GitHub Actions

> **Status:** A personal learning project: a deliberately vulnerable Node.js app, scanned by a five-stage DevSecOps pipeline (GitHub Actions and Azure Pipelines) and then fixed. Never deploy it publicly.

**What this shows:** I took a small web app, wired five automated security checks into a CI/CD pipeline, found real issues, fixed them, and made the pipeline block a vulnerable dependency.

## Pipeline

```mermaid
flowchart LR
  A[Secrets: gitleaks] --> B[SAST: Semgrep] --> C[SCA: npm audit] --> D[Container and K8s: Trivy] --> E[DAST: ZAP baseline]
```

| Stage | Tool | Catches |
|---|---|---|
| Secrets | gitleaks | keys and passwords committed to Git |
| SAST | Semgrep | insecure code patterns (SQL injection, XSS) |
| SCA | npm audit | known-vulnerable dependencies |
| Container + IaC | Trivy | vulnerable base image, insecure Kubernetes manifest, SBOM |
| DAST | OWASP ZAP baseline | missing headers and runtime issues (no high findings) |

## Results: before and after

| Scan | Tool | Before | After | Fix |
|---|---|---|---|---|
| Secrets | gitleaks | 1 | 0 (old key ignored by fingerprint) | key moved to env var ([85b7fa5](https://github.com/Kuldeep85/devsecops-pipeline-lab/commit/85b7fa5)) |
| SAST | Semgrep | 4 | 0 | secret, SQL injection, XSS ([85b7fa5](https://github.com/Kuldeep85/devsecops-pipeline-lab/commit/85b7fa5)) |
| SCA | npm audit | 8 | 0 | express and lodash upgrade ([3bed36a](https://github.com/Kuldeep85/devsecops-pipeline-lab/commit/3bed36a)) |
| Container image | Trivy | 422 HIGH/CRITICAL | 42 | node:22-alpine, non-root ([3bed36a](https://github.com/Kuldeep85/devsecops-pipeline-lab/commit/3bed36a)) |
| Kubernetes manifest | Trivy config | 20 (4 high) | 4 (0 high) | hardened manifest, see [k8s/README.md](k8s/README.md) |
| DAST | OWASP ZAP | 3 alerts + 1 info | 3 alerts + 1 info | not fixed (headers; planned: helmet) |
| Pipeline gate | SCA step | report-only | enforced | [abfc6bc](https://github.com/Kuldeep85/devsecops-pipeline-lab/commit/abfc6bc) |

**Honest notes**
- The old demo secret is only *ignored by fingerprint*; it remains in git history. A real key would be rotated first, then history cleaned.
- The 42 remaining image findings are in the base image's npm and Alpine packages, not in the app's dependencies.
- ZAP results did not change; the header fixes are still to do.

## Screenshots
| Baseline run (report-only) | Enforced failure | Final green run |
|---|---|---|
| ![baseline](docs/screenshots/day-29-github-run.png) | ![enforced failure](docs/screenshots/day-30-enforce-fail.png) | ![passing](docs/screenshots/day-30-enforce-pass.png) |

## What I would do next
- Terraform and IaC scanning (Checkov or Trivy)
- Signed images (cosign) and SBOM verification
- Secrets in a vault instead of environment variables
- Policy as code (Kyverno or OPA Gatekeeper)

## Kubernetes and OpenShift
The hardened manifest ran on a local kind cluster and on the Red Hat Developer Sandbox (OpenShift), with a different image and port 8080. This is a sandbox, not production.

## Safety
Use personal accounts only. The app is deliberately vulnerable and must never be deployed publicly.
---

## Repository layout

```
app/                 demo Node/Express app + Dockerfile (weak) + Dockerfile.hardened
semgrep/             your custom Semgrep rule
k8s/insecure-example "before" Kubernetes manifest        k8s/hardened  "after" manifest
scripts/             one script per scan (used by BOTH pipelines and by `make`)
azure-pipelines.yml  Azure DevOps YAML pipeline          .github/workflows/devsecops.yml  GitHub Actions
docs/findings-log.md your before/after evidence table    notes/practice-log.md  daily practice log
```
---

## no IaC scanning, no cloud, no runtime monitoring, no image signing
1. What is the difference between SAST, DAST and SCA, and where does each run in a pipeline?
2. What did each tool find, and which findings were false positives or low value?
3. Why start in report-only mode and then enforce?
4. How would you handle a secret that was already committed? (rotate first, then clean history)
5. Why run as a non-root user, drop capabilities and set resource limits?
6. What is an SBOM and why would a customer ask for one?
7. What would break if this ran on OpenShift instead of plain Kubernetes? (restricted security context, arbitrary UIDs)
8. What is *not* covered by this project? (be honest: no IaC, no cloud, no runtime monitoring)
