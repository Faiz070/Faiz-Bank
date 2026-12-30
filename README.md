# Faiz Bank — Online Banking System

An educational banking simulation built with Java 25, Spring Boot 4.2.1, Maven, MySQL 8.4, Redis, RabbitMQ, Mailpit, React, Vite, and Tailwind CSS. It is not a real bank and does not handle real funds.

## Run the complete local stack on Windows

1. Copy `.env.example` to `.env` and replace all placeholder values. Use a JWT secret of at least 32 characters, an admin password of at least 12 characters, and unique local DB/RabbitMQ/Grafana passwords.
2. In PowerShell from the project root:

   ```powershell
   docker compose --env-file .env up -d --build --wait
   ```

3. Open `http://localhost:8088`. Health is at `/actuator/health`, Swagger UI at `http://localhost:8088/swagger-ui/index.html`, Prometheus at `http://localhost:9090`, Grafana at `http://localhost:3000`, and Mailpit at `http://localhost:8025`.

The Compose backend uses two replicas behind Nginx. MySQL is the source of truth for balances and ledger data. Redis holds short-lived caches and rate-limit counters. Transactional outbox rows are published to RabbitMQ for notification email delivery.

## IntelliJ development

Start the supporting services, then load `.env` into PowerShell before running Spring Boot from IntelliJ or Maven:

```powershell
docker compose --env-file .env up -d --wait mysql redis rabbitmq mailpit
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#=]+)=(.*)$') {
    [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process')
  }
}
$env:SPRING_RABBITMQ_USERNAME = $env:RABBITMQ_USER
$env:SPRING_RABBITMQ_PASSWORD = $env:RABBITMQ_PASSWORD
mvn -f backend/pom.xml spring-boot:run
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

The frontend dev server runs at `http://localhost:5173` and proxies `/api` to the backend on port 8080. First startup applies Flyway migrations and provisions the admin account from the environment.

## API highlights

- Customer history search: `GET /api/v1/transactions/search?accountNumber=...&type=DEPOSIT&direction=CREDIT&from=2026-01-01&to=2026-12-31&sort=amount&order=desc&page=0&size=20`.
- Details: `GET /api/v1/transactions/{reference}?accountNumber=...`.
- Filtered statements: `/api/v1/statements/csv?accountNumber=...` and `/api/v1/statements/pdf?accountNumber=...` (up to 1,000 matching rows).
- Notifications: `GET /api/v1/notifications` and `PATCH /api/v1/notifications/{id}/read`.
- Admin reversal: `POST /api/v1/admin/transactions/{reference}/reversal` with `{"reason":"..."}`.
- Admin adjustment: `POST /api/v1/admin/accounts/{id}/adjustments` with `{"amount":25.00,"direction":"CREDIT","reason":"..."}`.
- Reconciliation: `GET /api/v1/admin/reconciliation`.

## Verify

```powershell
mvn -f backend/pom.xml verify
cd frontend
npm test
npm run build
```

`verify` runs JUnit/Mockito and a Testcontainers MySQL migration test when Docker is available. Without a working Docker daemon, that integration test is skipped. To run the k6 smoke/load profile, install k6, start the stack, then set `TEST_EMAIL` and `TEST_PASSWORD` in PowerShell and run `k6 run tests/load/smoke.js` from the repository root.

See [the project checklist](docs/CHECKLIST.md), [deployment guide](docs/DEPLOYMENT.md), [architecture diagrams](docs/ARCHITECTURE.md), and [Postman collection](docs/postman_collection.json).
