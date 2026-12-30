package com.bank.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class LedgerRepository {
    public record Locked(long id, String status, BigDecimal balance) {}
    private final JdbcClient db;

    public LedgerRepository(JdbcClient db) { this.db = db; }

    public Optional<Long> ownedAccount(String number, long userId) {
        return db.sql("select a.id from accounts a join customers c on c.id = a.customer_id where a.account_number = ? and c.user_id = ?")
                .params(number, userId).query(Long.class).optional();
    }
    public Optional<Long> customerAccount(String number) {
        return db.sql("select id from accounts where account_number = ? and kind = 'CUSTOMER'")
                .param(number).query(Long.class).optional();
    }
    public Optional<String> recipientName(String number) {
        return db.sql("select c.full_name from accounts a join customers c on c.id = a.customer_id where a.account_number = ? and a.status in ('ACTIVE','FROZEN')")
                .param(number).query(String.class).optional();
    }
    public List<Map<String, Object>> accounts(long userId) {
        return db.sql("select a.account_number accountNumber, a.type, a.status, cast(a.balance as char) balance from accounts a join customers c on c.id = a.customer_id where c.user_id = ?")
                .param(userId).query().listOfRows();
    }
    public Locked lock(long id) {
        return db.sql("select id, status, balance from accounts where id = ? for update").param(id)
                .query((rs, n) -> new Locked(rs.getLong(1), rs.getString(2), rs.getBigDecimal(3))).single();
    }
    public long systemCash() {
        return db.sql("select id from accounts where account_number = 'SYS-CASH'").query(Long.class).single();
    }
    public BigDecimal spentSince(long account, java.time.LocalDateTime since) {
        return db.sql("select coalesce(sum(amount),0) from transaction_history where account_id = ? and type in ('WITHDRAWAL','TRANSFER_OUT') and created_at >= ?")
                .params(account, since).query(BigDecimal.class).single();
    }
    public void claimKey(long userId, String key, String hash) {
        db.sql("insert into idempotency_records (user_id, idem_key, request_hash) values (?,?,?)")
                .params(userId, key, hash).update();
    }
    public Map<String, Object> storedKey(long userId, String key) {
        return db.sql("select request_hash, response_body->>'$.reference' reference from idempotency_records where user_id = ? and idem_key = ?")
                .params(userId, key).query().singleRow();
    }
    public void completeKey(long userId, String key, String reference) {
        db.sql("update idempotency_records set response_status = 201, response_body = json_object('reference', ?) where user_id = ? and idem_key = ?")
                .params(reference, userId, key).update();
    }
    public void setBalance(long id, BigDecimal balance) {
        db.sql("update accounts set balance = ?, version = version + 1 where id = ?").params(balance, id).update();
    }
    public long transaction(String ref, long account, String type, String direction, BigDecimal amount, BigDecimal after) {
        var key = new GeneratedKeyHolder();
        db.sql("insert into transaction_history (reference, account_id, type, direction, amount, balance_after) values (?,?,?,?,?,?)")
                .params(ref, account, type, direction, amount, after).update(key);
        return key.getKey().longValue();
    }
    public void entry(String journal, long account, Long txn, String direction, BigDecimal amount) {
        db.sql("insert into ledger_entries (journal_id, account_id, transaction_id, direction, amount) values (?,?,?,?,?)")
                .params(journal, account, txn, direction, amount).update();
    }
    public void transfer(String ref, long from, long to, BigDecimal amount, long debit, long credit) {
        db.sql("insert into transfers (reference, from_account_id, to_account_id, amount, debit_txn_id, credit_txn_id) values (?,?,?,?,?,?)")
                .params(ref, from, to, amount, debit, credit).update();
    }
    public void audit(long userId, String action, long accountId) {
        db.sql("insert into audit_logs (actor_user_id, action, target_type, target_id) values (?,?,'ACCOUNT',?)")
                .params(userId, action, accountId).update();
    }
    public void notifyUser(long userId, String type, String message) {
        db.sql("insert into notifications (user_id, type, message) values (?,?,?)").params(userId, type, message).update();
        db.sql("insert into outbox_events(event_type,payload) select 'notification.email',json_object('userId',u.id,'email',u.email,'type',?,'message',?) from users u where u.id=?")
                .params(type, message, userId).update();
    }
    public void notifyAccount(long accountId, String type, String message) {
        db.sql("insert into notifications (user_id, type, message) select c.user_id, ?, ? from accounts a join customers c on c.id=a.customer_id where a.id=?")
                .params(type, message, accountId).update();
        db.sql("insert into outbox_events(event_type,payload) select 'notification.email',json_object('userId',u.id,'email',u.email,'type',?,'message',?) from accounts a join customers c on c.id=a.customer_id join users u on u.id=c.user_id where a.id=?")
                .params(type, message, accountId).update();
    }
    public List<Map<String, Object>> notifications(long userId, int page) {
        return db.sql("select id, type, message, read_at is not null read, date_format(created_at,'%Y-%m-%dT%H:%i:%sZ') createdAt from notifications where user_id=? order by id desc limit 20 offset ?")
                .params(userId, page * 20L).query().listOfRows();
    }
    public int markNotificationRead(long userId, long notificationId) {
        return db.sql("update notifications set read_at=coalesce(read_at, current_timestamp(6)) where id=? and user_id=?")
                .params(notificationId, userId).update();
    }
    public List<Map<String, Object>> history(long accountId, int page) {
        return db.sql("select reference, type, direction, cast(amount as char) amount, cast(balance_after as char) balanceAfter, date_format(created_at, '%Y-%m-%dT%H:%i:%sZ') createdAt from transaction_history where account_id = ? order by created_at desc, id desc limit 20 offset ?")
                .params(accountId, page * 20L).query().listOfRows();
    }
}
