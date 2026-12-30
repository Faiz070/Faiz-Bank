# Deployment and operations

This repository is an educational simulation. Keep it on private networks and use throwaway credentials and data.

## Local Docker stack

1. Copy `.env.example` to `.env` and replace every placeholder. Keep `.env` out of source control.
2. Build and start the stack:

   ```powershell
   docker compose --env-file .env up -d --build --wait
   ```

3. Open `http://localhost:8088` for the UI, `http://localhost:8088/actuator/health` for health, `http://localhost:9090` for Prometheus, and `http://localhost:3000` for Grafana. Mailpit is at `http://localhost:8025`; RabbitMQ management is at `http://localhost:15672`.
4. The API has two replicas by default. To change the local count, for example, use `docker compose --env-file .env up -d --scale backend=3`.

## IntelliJ backend workflow

Start only dependencies:

```powershell
docker compose --env-file .env up -d --wait mysql redis rabbitmq mailpit
```

Import `.env` into the current PowerShell process using the snippet in the root README, then set the RabbitMQ Spring variable before starting `BankApplication`:

```powershell
$env:SPRING_RABBITMQ_USERNAME = $env:RABBITMQ_USER
$env:SPRING_RABBITMQ_PASSWORD = $env:RABBITMQ_PASSWORD
mvn -f backend/pom.xml spring-boot:run
```

The frontend dev server runs with `cd frontend; npm ci; npm run dev` and proxies `/api` to port 8080.

## Backup and restore

Create a timestamped SQL dump with `./ops/backup.ps1`. Store it outside the project on a protected device. Restore only after reviewing the file and taking a fresh backup:

```powershell
./ops/restore.ps1 -BackupFile ./backups/bank-YYYYMMDD-HHMMSS.sql -Force
```

The restore script requires `-Force`, imports the dump into the configured database, and fails if the file is missing or empty. Verify the application health endpoint and run the reconciliation endpoint after restore.

## Rollback

Tag each known-good backend and frontend image before deploying. Set `BACKEND_IMAGE` and `FRONTEND_IMAGE` in `.env` to those immutable tags, then recreate the services with `docker compose --env-file .env up -d --no-build`. Check health and reconciliation before routing users back to the stack. Do not roll back Flyway migrations by editing the schema in place; restore a tested database backup or ship a forward migration.

## Telemetry

Prometheus scrapes `/actuator/prometheus`. Grafana is provisioned with the local Prometheus source. OpenTelemetry traces are sent to the collector at OTLP HTTP `4318`; the current collector writes traces to its debug exporter. Replace that exporter with a persistent tracing backend for longer retention.
