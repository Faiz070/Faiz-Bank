# Data and service diagrams

## Entity relationships

```mermaid
erDiagram
  USERS ||--o| CUSTOMERS : has
  USERS }o--o{ ROLES : assigned
  CUSTOMERS ||--o{ ACCOUNTS : owns
  ACCOUNTS ||--o{ TRANSACTION_HISTORY : records
  TRANSACTION_HISTORY ||--o| TRANSACTION_HISTORY : reversal_of
  ACCOUNTS ||--o{ LEDGER_ENTRIES : posts
  TRANSACTION_HISTORY ||--o{ LEDGER_ENTRIES : represented_by
  ACCOUNTS ||--o{ TRANSFERS : source_or_target
  USERS ||--o{ REFRESH_TOKENS : holds
  USERS ||--o{ PASSWORD_RESET_TOKENS : requests
  USERS ||--o{ IDEMPOTENCY_RECORDS : claims
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ AUDIT_LOGS : performs
```

## Runtime architecture

```mermaid
flowchart LR
  Browser[React and Vite UI] --> Edge[Nginx and Brotli]
  Edge -->|least connections| API1[Spring Boot instance]
  Edge --> API2[Spring Boot instance]
  API1 --> DB[(MySQL source of truth)]
  API2 --> DB
  API1 <--> Cache[(Redis cache and rate limits)]
  API2 <--> Cache
  API1 --> Outbox[MySQL transactional outbox]
  API2 --> Outbox
  Outbox --> MQ[RabbitMQ]
  MQ --> Mail[Mailpit / SMTP]
  API1 --> Metrics[Prometheus scrape]
  API2 --> Metrics
  Metrics --> Grafana[Grafana]
  API1 --> OTEL[OpenTelemetry Collector]
  API2 --> OTEL
```

MySQL is authoritative for balances, ledger entries, transactions, and notifications. Redis is a short-lived read cache and rate-limit store. Notification mail is dispatched asynchronously from committed outbox rows; delivery is at least once, so external SMTP may receive a duplicate if a process stops after publish and before the database acknowledgement commits.
