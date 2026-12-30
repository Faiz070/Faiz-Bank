package com.bank.service.impl;

import com.bank.exception.ApiException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;

@Service
@PreAuthorize("hasRole('ADMIN')")
public class LedgerAdminService {
    private final JdbcClient db;
    public LedgerAdminService(JdbcClient db) { this.db = db; }

    @Transactional
    @CacheEvict(cacheNames = "adminDashboard", allEntries = true)
    public Map<String, Object> adjust(long actor, long accountId, BigDecimal amount, String direction, String reason) {
        if (amount == null || amount.signum() <= 0 || amount.scale() > 2 || amount.precision() > 19)
            throw new ApiException(400, "INVALID_AMOUNT", "Amount must be positive and have at most two decimal places");
        if (!"DEBIT".equals(direction) && !"CREDIT".equals(direction)) throw new ApiException(400, "INVALID_DIRECTION", "Direction must be DEBIT or CREDIT");
        var account = lock(accountId);
        if (!"ACTIVE".equals(account.status())) throw new ApiException(422, "ACCOUNT_UNAVAILABLE", "Account must be active for an adjustment");
        var after = "CREDIT".equals(direction) ? account.balance().add(amount) : account.balance().subtract(amount);
        if (after.signum() < 0) throw new ApiException(422, "INSUFFICIENT_FUNDS", "Adjustment would make the balance negative");
        db.sql("update accounts set balance=?, version=version+1 where id=?").params(after, accountId).update();
        String ref = "A" + UUID.randomUUID().toString().replace("-", "");
        long txn = addTxn(ref, accountId, "ADJUSTMENT", direction, amount, after, reason, null);
        String journal = UUID.randomUUID().toString();
        entry(journal, accountId, txn, direction, amount);
        entry(journal, systemCash(), null, "DEBIT".equals(direction) ? "CREDIT" : "DEBIT", amount);
        notifyAccount(accountId, "ADJUSTMENT", "Account adjustment " + ref + ": " + amount.toPlainString());
        audit(actor, "ADJUSTMENT", accountId, reason);
        return Map.of("reference", ref);
    }

    @Transactional
    @CacheEvict(cacheNames = "adminDashboard", allEntries = true)
    public Map<String, Object> reverse(long actor, String reference, String reason) {
        var original = db.sql("select id, account_id, type, direction, amount, cast(balance_after as char) balanceAfter from transaction_history where reference=? for update")
                .param(reference).query().listOfRows().stream().findFirst().orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Transaction not found"));
        long id = ((Number) original.get("id")).longValue();
        long accountId = ((Number) original.get("account_id")).longValue();
        String type = original.get("type").toString();
        if ("REVERSAL".equals(type)) throw new ApiException(422, "ALREADY_REVERSED", "A reversal cannot be reversed");
        Integer exists = db.sql("select count(*) from transaction_history where reversal_of=?").param(id).query(Integer.class).single();
        if (exists > 0) throw new ApiException(409, "ALREADY_REVERSED", "Transaction has already been reversed");
        var transfer = db.sql("select from_account_id, to_account_id, debit_txn_id, credit_txn_id, amount from transfers where debit_txn_id=? or credit_txn_id=?")
                .params(id, id).query().listOfRows().stream().findFirst();
        if (transfer.isPresent()) return reverseTransfer(actor, reference, reason, transfer.get());
        var account = lock(accountId);
        BigDecimal amount = (BigDecimal) original.get("amount");
        String direction = "DEBIT".equals(original.get("direction")) ? "CREDIT" : "DEBIT";
        var after = "CREDIT".equals(direction) ? account.balance().add(amount) : account.balance().subtract(amount);
        if (after.signum() < 0) throw new ApiException(422, "INSUFFICIENT_FUNDS", "Account no longer has funds for this reversal");
        db.sql("update accounts set balance=?, version=version+1 where id=?").params(after, accountId).update();
        String reversalRef = "R" + UUID.randomUUID().toString().replace("-", "");
        long txn = addTxn(reversalRef, accountId, "REVERSAL", direction, amount, after, reason, id);
        String journal = UUID.randomUUID().toString();
        entry(journal, accountId, txn, direction, amount);
        entry(journal, systemCash(), null, "DEBIT".equals(direction) ? "CREDIT" : "DEBIT", amount);
        notifyAccount(accountId, "REVERSAL", "Transaction " + reference + " reversed as " + reversalRef);
        audit(actor, "REVERSAL", accountId, reason);
        return Map.of("reference", reversalRef);
    }

    private Map<String, Object> reverseTransfer(long actor, String reference, String reason, Map<String, Object> transfer) {
        long from = ((Number) transfer.get("from_account_id")).longValue();
        long to = ((Number) transfer.get("to_account_id")).longValue();
        long debitId = ((Number) transfer.get("debit_txn_id")).longValue();
        long creditId = ((Number) transfer.get("credit_txn_id")).longValue();
        var debitReversed = db.sql("select count(*) from transaction_history where reversal_of in (?,?)").params(debitId, creditId).query(Integer.class).single();
        if (debitReversed > 0) throw new ApiException(409, "ALREADY_REVERSED", "Transfer has already been reversed");
        var first = lock(Math.min(from, to));
        var second = lock(Math.max(from, to));
        var source = from == first.id() ? first : second;
        var target = to == first.id() ? first : second;
        BigDecimal amount = (BigDecimal) transfer.get("amount");
        var targetAfter = target.balance().subtract(amount);
        if (targetAfter.signum() < 0) throw new ApiException(422, "INSUFFICIENT_FUNDS", "Recipient no longer has funds for this reversal");
        var sourceAfter = source.balance().add(amount);
        db.sql("update accounts set balance=?, version=version+1 where id=?").params(sourceAfter, from).update();
        db.sql("update accounts set balance=?, version=version+1 where id=?").params(targetAfter, to).update();
        String ref = "R" + UUID.randomUUID().toString().replace("-", "");
        long credit = addTxn(ref + "-C", from, "REVERSAL", "CREDIT", amount, sourceAfter, reason, debitId);
        long debit = addTxn(ref + "-D", to, "REVERSAL", "DEBIT", amount, targetAfter, reason, creditId);
        String journal = UUID.randomUUID().toString();
        entry(journal, from, credit, "CREDIT", amount);
        entry(journal, to, debit, "DEBIT", amount);
        notifyAccount(from, "REVERSAL", "Transfer " + reference + " reversed as " + ref);
        notifyAccount(to, "REVERSAL", "Transfer " + reference + " reversed as " + ref);
        audit(actor, "REVERSAL", from, reason);
        return Map.of("reference", ref);
    }

    public Map<String, Object> reconcile() {
        var journals = db.sql("select journal_id journalId, cast(sum(case when direction='DEBIT' then amount else 0 end) as char) debits, cast(sum(case when direction='CREDIT' then amount else 0 end) as char) credits, count(*) entries from ledger_entries group by journal_id having sum(case when direction='DEBIT' then amount else -amount end)<>0 order by journal_id limit 500").query().listOfRows();
        var balances = db.sql("select a.id accountId, a.account_number accountNumber, cast(a.balance as char) storedBalance, cast(coalesce(sum(case when l.direction='CREDIT' then l.amount else -l.amount end),0) as char) ledgerBalance from accounts a left join ledger_entries l on l.account_id=a.id where a.kind='CUSTOMER' group by a.id,a.account_number,a.balance having a.balance<>coalesce(sum(case when l.direction='CREDIT' then l.amount else -l.amount end),0) order by a.id limit 500").query().listOfRows();
        return Map.of("balanced", journals.isEmpty() && balances.isEmpty(), "unbalancedJournals", journals, "accountBalanceMismatches", balances);
    }

    private record Account(long id, String status, BigDecimal balance) {}
    private Account lock(long id) {
        return db.sql("select id,status,balance from accounts where id=? and kind='CUSTOMER' for update").param(id)
                .query((rs, n) -> new Account(rs.getLong(1), rs.getString(2), rs.getBigDecimal(3))).optional()
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Customer account not found"));
    }
    private long addTxn(String ref, long account, String type, String direction, BigDecimal amount, BigDecimal after, String description, Long reversalOf) {
        var key = new org.springframework.jdbc.support.GeneratedKeyHolder();
        db.sql("insert into transaction_history(reference,account_id,type,direction,amount,balance_after,description,reversal_of) values(?,?,?,?,?,?,?,?)")
                .params(ref, account, type, direction, amount, after, description, reversalOf).update(key);
        return key.getKey().longValue();
    }
    private void entry(String journal, long account, Long txn, String direction, BigDecimal amount) {
        db.sql("insert into ledger_entries(journal_id,account_id,transaction_id,direction,amount) values(?,?,?,?,?)").params(journal, account, txn, direction, amount).update();
    }
    private long systemCash() { return db.sql("select id from accounts where account_number='SYS-CASH'").query(Long.class).single(); }
    private void notifyAccount(long account, String type, String message) {
        db.sql("insert into notifications(user_id,type,message) select c.user_id,?,? from accounts a join customers c on c.id=a.customer_id where a.id=?").params(type, message, account).update();
        db.sql("insert into outbox_events(event_type,payload) select 'notification.email',json_object('userId',u.id,'email',u.email,'type',?,'message',?) from accounts a join customers c on c.id=a.customer_id join users u on u.id=c.user_id where a.id=?").params(type, message, account).update();
    }
    private void audit(long actor, String action, long account, String reason) {
        db.sql("insert into audit_logs(actor_user_id,action,target_type,target_id,details) values(?,?,'ACCOUNT',?,json_object('reason',?))").params(actor, action, account, reason).update();
    }
}
