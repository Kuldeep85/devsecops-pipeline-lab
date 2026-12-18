# Insecure vs hardened Kubernetes manifest

| Setting | Insecure (`k8s/insecure-example`) | Hardened (`k8s/hardened`) |
|---|---|---|
| Privilege | `privileged: true` | `allowPrivilegeEscalation: false` |
| User | `runAsUser: 0` (root) | `runAsNonRoot: true` |
| Network | `hostNetwork: true` | normal pod network |
| Image | `demo-app:latest` | pinned tag `1.0.0` |
| Resources | no requests or limits | CPU and memory requests and limits |
| Filesystem and capabilities | writable root, default capabilities | `readOnlyRootFilesystem: true`, `capabilities: drop: ["ALL"]`, seccomp `RuntimeDefault` |

Trivy config scan: insecure **20** findings (4 high) versus hardened **4** (0 high).
Remaining hardened findings: default namespace, runAsUser/runAsGroup not above 10000, placeholder registry.
Deployed on the Red Hat Developer Sandbox with a different image and port (8080); it ran under OpenShift's restricted policy.