CREATE TABLE users (id BIGINT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(254) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE, failed_attempts INT NOT NULL DEFAULT 0, locked_until DATETIME(6),
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6));
CREATE TABLE roles (id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(30) NOT NULL UNIQUE, created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6));
CREATE TABLE user_roles (user_id BIGINT NOT NULL, role_id BIGINT NOT NULL, PRIMARY KEY (user_id, role_id),
 FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (role_id) REFERENCES roles(id));
CREATE TABLE customers (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL UNIQUE, full_name VARCHAR(120) NOT NULL,
 date_of_birth DATE NOT NULL, mobile VARCHAR(16) NOT NULL UNIQUE, address VARCHAR(500) NOT NULL, version BIGINT NOT NULL DEFAULT 0,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
 INDEX (full_name), FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE accounts (id BIGINT AUTO_INCREMENT PRIMARY KEY, account_number VARCHAR(20) NOT NULL UNIQUE, customer_id BIGINT,
 kind ENUM('CUSTOMER','SYSTEM') NOT NULL, type ENUM('SAVINGS','CURRENT'), status ENUM('ACTIVE','BLOCKED','FROZEN','CLOSED') NOT NULL DEFAULT 'ACTIVE',
 balance DECIMAL(19,2), version BIGINT NOT NULL DEFAULT 0,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
 FOREIGN KEY (customer_id) REFERENCES customers(id),
 CHECK ((kind='CUSTOMER' AND customer_id IS NOT NULL AND type IS NOT NULL AND balance IS NOT NULL AND balance >= 0)
     OR (kind='SYSTEM' AND customer_id IS NULL AND balance IS NULL)));
CREATE TABLE transaction_history (id BIGINT AUTO_INCREMENT PRIMARY KEY, reference VARCHAR(40) NOT NULL UNIQUE, account_id BIGINT NOT NULL,
 type ENUM('DEPOSIT','WITHDRAWAL','TRANSFER_IN','TRANSFER_OUT','ADJUSTMENT','REVERSAL') NOT NULL, direction ENUM('DEBIT','CREDIT') NOT NULL,
 amount DECIMAL(19,2) NOT NULL CHECK (amount > 0), balance_after DECIMAL(19,2) NOT NULL, description VARCHAR(255), reversal_of BIGINT UNIQUE,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX (account_id, created_at, id),
 FOREIGN KEY (account_id) REFERENCES accounts(id), FOREIGN KEY (reversal_of) REFERENCES transaction_history(id));
CREATE TABLE ledger_entries (id BIGINT AUTO_INCREMENT PRIMARY KEY, journal_id CHAR(36) NOT NULL, account_id BIGINT NOT NULL, transaction_id BIGINT,
 direction ENUM('DEBIT','CREDIT') NOT NULL, amount DECIMAL(19,2) NOT NULL CHECK (amount > 0), created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 INDEX (journal_id), INDEX (account_id, id), FOREIGN KEY (account_id) REFERENCES accounts(id), FOREIGN KEY (transaction_id) REFERENCES transaction_history(id));
CREATE TABLE transfers (id BIGINT AUTO_INCREMENT PRIMARY KEY, reference VARCHAR(40) NOT NULL UNIQUE, from_account_id BIGINT NOT NULL, to_account_id BIGINT NOT NULL,
 amount DECIMAL(19,2) NOT NULL CHECK (amount > 0), debit_txn_id BIGINT NOT NULL UNIQUE, credit_txn_id BIGINT NOT NULL UNIQUE,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY (from_account_id) REFERENCES accounts(id), FOREIGN KEY (to_account_id) REFERENCES accounts(id),
 FOREIGN KEY (debit_txn_id) REFERENCES transaction_history(id), FOREIGN KEY (credit_txn_id) REFERENCES transaction_history(id));
CREATE TABLE refresh_tokens (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL, token_hash CHAR(64) NOT NULL UNIQUE, family_id CHAR(36) NOT NULL,
 expires_at DATETIME(6) NOT NULL, revoked_at DATETIME(6), created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX (family_id), FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE password_reset_tokens (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL, token_hash CHAR(64) NOT NULL UNIQUE,
 expires_at DATETIME(6) NOT NULL, used_at DATETIME(6), created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE idempotency_records (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL, idem_key VARCHAR(80) NOT NULL, request_hash CHAR(64) NOT NULL,
 response_status INT, response_body JSON, created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE (user_id, idem_key), FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE audit_logs (id BIGINT AUTO_INCREMENT PRIMARY KEY, actor_user_id BIGINT, action VARCHAR(60) NOT NULL, target_type VARCHAR(40), target_id BIGINT,
 details JSON, correlation_id VARCHAR(64), created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 INDEX (actor_user_id, created_at), INDEX (target_type, target_id), FOREIGN KEY (actor_user_id) REFERENCES users(id));
CREATE TABLE notifications (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL, type VARCHAR(40) NOT NULL, message VARCHAR(500) NOT NULL,
 read_at DATETIME(6), created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX (user_id, created_at), FOREIGN KEY (user_id) REFERENCES users(id));
CREATE TABLE outbox_events (id BIGINT AUTO_INCREMENT PRIMARY KEY, event_type VARCHAR(60) NOT NULL, payload JSON NOT NULL, published_at DATETIME(6),
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX (published_at));
CREATE TRIGGER transaction_history_no_update BEFORE UPDATE ON transaction_history FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'transaction_history is append-only';
CREATE TRIGGER transaction_history_no_delete BEFORE DELETE ON transaction_history FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'transaction_history is append-only';
CREATE TRIGGER ledger_entries_no_update BEFORE UPDATE ON ledger_entries FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ledger_entries is append-only';
CREATE TRIGGER ledger_entries_no_delete BEFORE DELETE ON ledger_entries FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ledger_entries is append-only';
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only';
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only';
