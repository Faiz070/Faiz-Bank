# Project checklist

## Baseline and round 1 — Transaction features

- [x] Java 25 backend compiles; 5 JUnit/Mockito tests pass (the Testcontainers test is skipped without Docker).
- [x] Vite production build and React Testing Library suite pass.
- [x] Compose YAML validates with `.env.example` values.
- [x] Search, filters, sorting, pagination, transaction details, CSV and PDF statements.
- [x] Admin reversals, adjustments, and reconciliation.
- [x] In-app notifications and transactional email outbox.
- [ ] Run the application end to end against MySQL, Redis, RabbitMQ, and Mailpit.

## Round 2 — Premium UI

- [x] Landing page, responsive sidebar, React Router protected customer/admin routes, theme toggle.
- [x] TanStack Query, React Hook Form, Zod, Recharts, Lucide, Framer Motion.
- [x] Separate admin dashboard, customer, transaction, reconciliation, and audit pages.
- [x] Skeleton loaders, empty states, transaction detail view, statement controls.

## Round 3 — Performance

- [x] Spring Cache with Redis and 30-second profile/dashboard TTLs; writes evict relevant cached data.
- [x] Profile lookup fetches its user relation with an EntityGraph; account and admin lists use bounded SQL pages.
- [x] UI uses inline SVG icons and CSS, with no raster image assets to resize.
- [ ] Measure query counts and cache hit rates against a running stack.

## Round 4 — Testing

- [x] Existing JUnit/Mockito tests plus statement renderer tests.
- [x] Testcontainers MySQL Flyway migration test is present.
- [x] Vitest and React Testing Library test are present.
- [x] k6 smoke/load script is present.
- [ ] Testcontainers MySQL test was skipped here because the Docker daemon is unavailable.
- [ ] k6 load profile has not been run; k6 is not available in this environment.

## Round 5 — Deployment architecture

- [x] Multi-stage backend and frontend Dockerfiles.
- [x] Nginx reverse proxy, Brotli, and least-connections backend pool.
- [x] Compose backend replicas, RabbitMQ durable queue/outbox flow, and Resilience4j circuit breaker/retry.
- [ ] Docker images and multi-container startup have not been built/run here because the Docker daemon is unavailable.

## Round 6 — Operations

- [x] Structured JSON logs, OpenTelemetry OTLP export, Prometheus endpoint, Grafana datasource.
- [x] Request/connect timeouts, graceful shutdown, PowerShell backup and guarded restore scripts, rollback guide.
- [ ] Backup, restore, and rollback procedures need a running stack and a disposable database to exercise.

## Round 7 — API and documentation

- [x] Swagger/OpenAPI configuration, Postman collection, ER/architecture diagrams, Windows setup and deployment guide.
- [ ] Swagger endpoint has not been smoke-tested in a running application.
