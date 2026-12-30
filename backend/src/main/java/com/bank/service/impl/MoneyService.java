package com.bank.service.impl;

import com.bank.dto.MoneyRequest;
import com.bank.exception.ApiException;
import com.bank.repository.LedgerRepository;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;

@Service
public class MoneyService {
    public enum Operation { DEPOSIT, WITHDRAWAL, TRANSFER }
    private final LedgerRepository ledger;

    public MoneyService(LedgerRepository ledger) { this.ledger = ledger; }

    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    @CacheEvict(cacheNames = "adminDashboard", allEntries = true)
    public Map<String, String> move(long userId, String key, Operation op, MoneyRequest r) {
        if (key.isBlank() || key.length() > 80) throw new ApiException(400, "BAD_KEY", "Invalid Idempotency-Key");
        var amount = r.amount().setScale(2);
        var hash = sha256(op + "|" + r.accountNumber() + "|" + r.toAccountNumber() + "|" + amount);
        try {
            ledger.claimKey(userId, key, hash);
        } catch (DuplicateKeyException e) {
            var stored = ledger.storedKey(userId, key);
            if (!hash.equals(stored.get("request_hash")))
                throw new ApiException(422, "KEY_REUSED", "This key was used for a different request");
            return Map.of("reference", String.valueOf(stored.get("reference")));
        }
        long own = ledger.ownedAccount(r.accountNumber(), userId).orElseThrow(MoneyService::notFound);
        var journal = UUID.randomUUID().toString();
        var ref = "T" + journal.replace("-", "");

        if (op == Operation.TRANSFER) {
            long to = ledger.customerAccount(r.toAccountNumber()).orElseThrow(MoneyService::notFound);
            if (to == own) throw new ApiException(422, "SAME_ACCOUNT", "Choose a different recipient");
            // lock in ascending id order so opposite transfers cannot deadlock on each other
            var first = ledger.lock(Math.min(own, to));
            var second = ledger.lock(Math.max(own, to));
            var source = first.id() == own ? first : second;
            var target = first.id() == to ? first : second;
            requireStatus(source, false);
            requireStatus(target, true);
            requireDailyLimit(own, amount);
            var sourceAfter = debit(source, amount);
            var targetAfter = target.balance().add(amount);
            ledger.setBalance(own, sourceAfter);
            ledger.setBalance(to, targetAfter);
            long out = ledger.transaction(ref + "-D", own, "TRANSFER_OUT", "DEBIT", amount, sourceAfter);
            long in = ledger.transaction(ref + "-C", to, "TRANSFER_IN", "CREDIT", amount, targetAfter);
            ledger.entry(journal, own, out, "DEBIT", amount);
            ledger.entry(journal, to, in, "CREDIT", amount);
            ledger.transfer(ref, own, to, amount, out, in);
            ledger.notifyUser(userId, "TRANSFER_SENT", "Transfer " + ref + " sent: " + amount.toPlainString());
            ledger.notifyAccount(to, "TRANSFER_RECEIVED", "Transfer " + ref + " received: " + amount.toPlainString());
        } else {
            boolean deposit = op == Operation.DEPOSIT;
            var account = ledger.lock(own);
            requireStatus(account, deposit);
            if (!deposit) requireDailyLimit(own, amount);
            var after = deposit ? account.balance().add(amount) : debit(account, amount);
            ledger.setBalance(own, after);
            long txn = ledger.transaction(ref, own, op.name(), deposit ? "CREDIT" : "DEBIT", amount, after);
            ledger.entry(journal, own, txn, deposit ? "CREDIT" : "DEBIT", amount);
            ledger.entry(journal, ledger.systemCash(), null, deposit ? "DEBIT" : "CREDIT", amount);
            ledger.notifyUser(userId, op.name(), op.name() + " " + ref + ": " + amount.toPlainString());
        }
        ledger.audit(userId, op.name(), own);
        ledger.completeKey(userId, key, ref);
        return Map.of("reference", ref);
    }

    // called while the account row is locked, so parallel requests cannot both pass
    private void requireDailyLimit(long account, BigDecimal amount) {
        var zone = ZoneId.of("Asia/Kolkata");
        var start = LocalDate.now(zone).atStartOfDay(zone).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime();
        if (ledger.spentSince(account, start).add(amount).compareTo(new BigDecimal("200000.00")) > 0)
            throw new ApiException(422, "DAILY_LIMIT", "Daily limit of 200000 for withdrawals and transfers exceeded");
    }

    private static void requireStatus(LedgerRepository.Locked a, boolean credit) {
        if (!("ACTIVE".equals(a.status()) || (credit && "FROZEN".equals(a.status()))))
            throw new ApiException(422, "ACCOUNT_UNAVAILABLE", "This account cannot be used");
    }
    private static BigDecimal debit(LedgerRepository.Locked a, BigDecimal amount) {
        if (a.balance().compareTo(amount) < 0) throw new ApiException(422, "INSUFFICIENT_FUNDS", "Insufficient balance");
        return a.balance().subtract(amount);
    }
    private static ApiException notFound() {
        return new ApiException(404, "NOT_FOUND", "Account not found");
    }
    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
