# ASK Career Guidance — Architecture, API & AWS Mumbai Deployment Guide

## 1. Platform Overview
ASK Career Guidance is a unified, role-based education consultancy and admission-management platform serving Perambalur, Tamil Nadu and surrounding districts.

### Roles & Portals
- **Public Website** (`/`): Home, Colleges (`/colleges`, `/colleges/[slug]`), Courses (`/courses`), Universities (`/universities`), Career Guidance & Cutoff Calculator (`/career-guidance`), Scholarships (`/scholarships`), Admission Process (`/admission-process`), Announcements (`/announcements`), About (`/about`), Services (`/services`), Contact (`/contact`), Privacy & Terms (`/policies/*`).
- **Student Portal** (`/student`, `/apply`, `/register`): OTP authentication, multi-step save-and-resume application wizard, private document vault, verification status tracking, printable acknowledgement, and consent-based parent access control.
- **Parent Portal** (`/parent`): Consent-gated read-only view of linked student progress.
- **Counsellor Workspace** (`/counsellor`): Strictly scoped to assigned leads, follow-up reminders, call notes, academic profile capture, and personal conversion metrics.
- **Admin Console** (`/admin`): Executive KPIs, Lead CRM (Table + Kanban, bulk assign, duplicate flags), Document Verification Queue & Admission Confirmation, College/Course/Fee Directory management, CMS & Announcements, CSV/PDF Reports, RBAC User Management, and Audit Trail.

## 2. REST API Endpoints (`/api/v1`)
- `GET /api/v1/health` — Database & service health probe
- `POST /api/v1/auth/login` — Staff/Admin password authentication
- `POST /api/v1/auth/otp/request` & `POST /api/v1/auth/otp/verify` — Mobile OTP login/registration/parent access
- `POST /api/v1/auth/logout` & `GET /api/v1/auth/me` — Session lifecycle
- `POST /api/v1/enquiries` — Public enquiry, callback & counselling appointment capture
- `GET/POST /api/v1/institutions` & `GET/PATCH /api/v1/institutions/[slug]` — College, course & fee directory
- `GET/POST/PUT /api/v1/scholarships` — Scholarship catalogue & student applications
- `GET/POST/PATCH /api/v1/cutoff` — Admin-maintained cutoff evaluation & rule updates
- `GET/POST/PATCH /api/v1/crm/leads` & `GET/PATCH /api/v1/crm/leads/[id]` — RBAC-scoped CRM operations
- `GET/PATCH /api/v1/student/portal` — Student application & parent consent management
- `POST /api/v1/documents`, `GET /api/v1/documents/[id]/download`, `POST /api/v1/documents/[id]/verify` — Private document vault
- `GET /api/v1/applications` & `POST /api/v1/applications/[id]/status` — Admission workflow transitions
- `GET /api/v1/parent/overview` — Consent-verified parent overview
- `GET /api/v1/admin/overview`, `GET /api/v1/admin/reports`, `GET/POST /api/v1/admin/cms`, `GET/POST/PATCH /api/v1/admin/users`, `GET /api/v1/admin/audit`

## 3. Production Deployment (AWS Mumbai `ap-south-1`)
1. Provision **Amazon RDS PostgreSQL** (`ap-south-1`), **Amazon S3** private bucket (block all public access, SSE-KMS enabled), and **AWS ECS Fargate** or EC2 container host behind CloudFront/ALB.
2. Copy `prisma/schema.postgres.prisma` datasource into `prisma/schema.prisma`, set `DATABASE_URL`, `JWT_SECRET` (256-bit random secret in AWS Secrets Manager), `APP_ENV=production`, and provider keys (`NOTIFICATION_PROVIDER_KEY`).
3. Run `npx prisma migrate deploy && npm run build && npm run start`.
4. Verify automated daily RDS snapshots and S3 versioning before production go-live.
