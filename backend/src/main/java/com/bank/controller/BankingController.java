package com.bank.controller;

import com.bank.dto.MoneyRequest;
import com.bank.exception.ApiException;
import com.bank.repository.LedgerRepository;
import com.bank.repository.TransactionRepository;
import com.bank.service.StatementRenderer;
import com.bank.service.impl.MoneyService;
import com.bank.service.impl.MoneyService.Operation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import java.util.List;
import java.util.Map;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1")
public class BankingController {
    private final MoneyService money;
    private final LedgerRepository ledger;
    private final TransactionRepository transactions;
    private final StatementRenderer statements;

    public BankingController(MoneyService money, LedgerRepository ledger, TransactionRepository transactions, StatementRenderer statements) {
        this.money = money;
        this.ledger = ledger;
        this.transactions = transactions;
        this.statements = statements;
    }

    @PostMapping("/transactions/deposit")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> deposit(@AuthenticationPrincipal Jwt jwt,
            @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody MoneyRequest r) {
        return money.move(user(jwt), key, Operation.DEPOSIT, r);
    }
    @PostMapping("/transactions/withdraw")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> withdraw(@AuthenticationPrincipal Jwt jwt,
            @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody MoneyRequest r) {
        return money.move(user(jwt), key, Operation.WITHDRAWAL, r);
    }
    @PostMapping("/transfers")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> transfer(@AuthenticationPrincipal Jwt jwt,
            @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody MoneyRequest r) {
        return money.move(user(jwt), key, Operation.TRANSFER, r);
    }
    @GetMapping("/accounts")
    public List<Map<String, Object>> accounts(@AuthenticationPrincipal Jwt jwt) {
        return ledger.accounts(user(jwt));
    }
    @GetMapping("/accounts/recipient")
    public Map<String, String> recipient(@RequestParam String accountNumber) {
        var name = ledger.recipientName(accountNumber)
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Recipient not found"));
        return Map.of("name", name.charAt(0) + "*** " + name.substring(name.lastIndexOf(' ') + 1).charAt(0) + "***");
    }
    @GetMapping("/transactions")
    public List<Map<String, Object>> history(@AuthenticationPrincipal Jwt jwt,
            @RequestParam String accountNumber, @RequestParam(defaultValue = "0") @Min(0) int page) {
        var id = ledger.ownedAccount(accountNumber, user(jwt))
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Account not found"));
        return ledger.history(id, Math.max(page, 0));
    }
    @GetMapping("/transactions/search")
    public TransactionRepository.Result search(@AuthenticationPrincipal Jwt jwt,
            @RequestParam String accountNumber, @RequestParam(required = false) String type,
            @RequestParam(required = false) String direction, @RequestParam(required = false) BigDecimal minAmount,
            @RequestParam(required = false) BigDecimal maxAmount, @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to, @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(defaultValue = "desc") String order, @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") int size) {
        long account = owned(accountNumber, user(jwt));
        var filter = filter(type, direction, minAmount, maxAmount, from, to, sort, order);
        if (page < 0 || size < 1 || size > 100) throw new ApiException(400, "INVALID_PAGE", "Page must be nonnegative and size must be 1 to 100");
        return transactions.search(account, page, size, filter);
    }
    @GetMapping("/transactions/{reference}")
    public Map<String, Object> detail(@AuthenticationPrincipal Jwt jwt, @RequestParam String accountNumber, @PathVariable String reference) {
        return transactions.detail(owned(accountNumber, user(jwt)), reference)
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Transaction not found"));
    }
    @GetMapping("/statements/{format}")
    public ResponseEntity<byte[]> statement(@AuthenticationPrincipal Jwt jwt, @PathVariable String format,
            @RequestParam String accountNumber, @RequestParam(required = false) String type,
            @RequestParam(required = false) String direction, @RequestParam(required = false) BigDecimal minAmount,
            @RequestParam(required = false) BigDecimal maxAmount, @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to, @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(defaultValue = "desc") String order) {
        if (!Set.of("csv", "pdf").contains(format.toLowerCase())) throw new ApiException(404, "NOT_FOUND", "Statement format not found");
        var filter = filter(type, direction, minAmount, maxAmount, from, to, sort, order);
        var result = transactions.search(owned(accountNumber, user(jwt)), 0, 100, filter);
        var rows = new java.util.ArrayList<>(result.items());
        for (int page = 1; result.hasNext() && page < 10; page++) {
            result = transactions.search(owned(accountNumber, user(jwt)), page, 100, filter);
            rows.addAll(result.items());
        }
        byte[] data = format.equalsIgnoreCase("csv") ? statements.csv(rows) : statements.pdf(rows);
        String filename = "statement-" + accountNumber + "." + format.toLowerCase();
        return ResponseEntity.ok().contentType(format.equalsIgnoreCase("csv") ? MediaType.parseMediaType("text/csv; charset=UTF-8") : MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"").body(data);
    }
    private long owned(String accountNumber, long userId) {
        return ledger.ownedAccount(accountNumber, userId).orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Account not found"));
    }
    private TransactionRepository.Filter filter(String type, String direction, BigDecimal minAmount, BigDecimal maxAmount,
            LocalDate from, LocalDate to, String sort, String order) {
        var types = Set.of("DEPOSIT", "WITHDRAWAL", "TRANSFER_IN", "TRANSFER_OUT", "ADJUSTMENT", "REVERSAL");
        if (type != null && !types.contains(type.toUpperCase())) throw new ApiException(400, "INVALID_FILTER", "Unknown transaction type");
        if (direction != null && !Set.of("DEBIT", "CREDIT").contains(direction.toUpperCase())) throw new ApiException(400, "INVALID_FILTER", "Direction must be DEBIT or CREDIT");
        if (minAmount != null && minAmount.signum() < 0 || maxAmount != null && maxAmount.signum() < 0 || minAmount != null && maxAmount != null && minAmount.compareTo(maxAmount) > 0)
            throw new ApiException(400, "INVALID_AMOUNT_RANGE", "Amount range is invalid");
        if (from != null && to != null && from.isAfter(to)) throw new ApiException(400, "INVALID_DATE_RANGE", "Start date must be on or before end date");
        if (!Set.of("createdAt", "amount", "type", "reference").contains(sort)) throw new ApiException(400, "INVALID_SORT", "Unsupported sort field");
        if (!Set.of("asc", "desc").contains(order.toLowerCase())) throw new ApiException(400, "INVALID_SORT", "Sort order must be asc or desc");
        return new TransactionRepository.Filter(type == null ? null : type.toUpperCase(), direction == null ? null : direction.toUpperCase(), minAmount, maxAmount,
                from == null ? null : from.atStartOfDay(), to == null ? null : to.plusDays(1).atStartOfDay(), sort,
                order.toUpperCase());
    }
    private static long user(Jwt jwt) { return Long.parseLong(jwt.getSubject()); }
}
