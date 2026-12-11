# 3-Tier DevSecOps Blog Platform on AWS EKS

> **Status:** reference implementation. The application, Dockerfiles, Kubernetes manifests,
> Terraform and the GitHub Actions security pipeline are written. ESLint and the frontend
> build were checked locally. Running the pipeline on GitHub and deploying to EKS is in
> progress, so the checklist at the bottom is not ticked yet.

A small blog (React + Node.js + PostgreSQL) used to practise **shifting security left** in a CI/CD pipeline
and running a 3-tier app on **AWS EKS** with Kubernetes security controls.

## Architecture

```mermaid
flowchart LR
  User --> ALB[AWS ALB Ingress]
  ALB --> FE[Frontend: React + nginx-unprivileged]
  FE -->|/api| BE[Backend: Node.js / Express]
  BE --> DB[(PostgreSQL StatefulSet + EBS volume)]
```

| Tier | Tech | Kubernetes object |
|---|---|---|
| Web | React (Vite) served by non-root nginx | Deployment (2 replicas) + Service |
| API | Node.js, Express, `pg` (parameterised queries, helmet) | Deployment (2 replicas) + Service |
| Data | PostgreSQL 16 | StatefulSet + PVC + Service |

## DevSecOps pipeline (`.github/workflows/ci.yml`)

| Stage | Tool | What it checks |
|---|---|---|
| Lint | ESLint | code quality for frontend and backend |
| Dependencies | `npm audit` | known vulnerabilities (fails on high) |
| Dockerfile | Hadolint | Dockerfile best practices |
| IaC | Checkov | Kubernetes manifests and Terraform misconfigurations (report mode first) |
| Image | Trivy | HIGH/CRITICAL CVEs in built images (fails the build) |
| Registry | GHCR | push only from `main`, after every scan passes |
| Deploy | kubectl on EKS | optional job, off until the repo variable `DEPLOY_ENABLED=true` is set |

## Security controls in the manifests

- Containers run as non-root, drop all Linux capabilities, block privilege escalation, use `RuntimeDefault` seccomp
- Read-only root filesystem on frontend and backend, resource requests and limits on every pod
- NetworkPolicies: deny all ingress, then allow only web -> api -> database
- Namespace Pod Security labels (`baseline` enforced, `restricted` warnings)
- Backend uses parameterised SQL, input validation, `helmet` headers
- **Known gap:** the demo Postgres password is a plain Kubernetes Secret with a placeholder value. Production would use AWS Secrets Manager with External Secrets.

## Repo layout

```
frontend/   React app, nginx.conf, Dockerfile (multi-stage)
backend/    Express API, Dockerfile
k8s/        namespace, postgres, backend, frontend, networkpolicies, ingress, kustomization
terraform/  VPC, EKS (network policy enabled), EBS CSI + Load Balancer Controller IAM roles
.github/    CI/CD pipeline
docker-compose.yml   local run
```

## Run locally (needs Docker only)

```bash
docker compose up --build
# open http://localhost:8080
```

## Deploy to EKS

Cost warning: EKS, NAT gateway and nodes cost real money. Run `terraform destroy` afterwards.

```bash
# 1. Infrastructure
cd terraform
terraform init && terraform apply
$(terraform output -raw configure_kubectl)
cd ..

# 2. AWS Load Balancer Controller (needs the IAM role from Terraform)
helm repo add eks https://aws.github.io/eks-charts && helm repo update
helm install aws-load-balancer-controller eks/aws-load-balancer-controller -n kube-system \
  --set clusterName=blog-platform \
  --set serviceAccount.create=true \
  --set serviceAccount.name=aws-load-balancer-controller \
  --set serviceAccount.annotations."eks\.amazonaws\.com/role-arn"=$(cd terraform && terraform output -raw lb_controller_role_arn)

# 3. Change the demo database password in k8s/postgres.yaml, then deploy
kubectl apply -k k8s
kubectl -n blog get pods,ingress
```

The GHCR images must be public (or add an image pull secret) for the cluster to pull them.

## Verify it works (keep screenshots in `docs/screenshots/`)

- [ ] `docker compose up --build` works and posts can be created at http://localhost:8080
- [ ] GitHub Actions run is green (lint, audit, Hadolint, Checkov, Trivy, push to GHCR)
- [ ] Checkov findings reviewed, then `soft_fail` turned off
- [ ] `terraform apply` succeeds and `kubectl get nodes` shows the nodes
- [ ] `kubectl -n blog get pods` shows backend, frontend and postgres running
- [ ] The ALB URL serves the app
- [ ] NetworkPolicy test: a pod other than the backend cannot reach postgres on 5432

Only keep a claim on your resume or in interviews if its box above is ticked.
