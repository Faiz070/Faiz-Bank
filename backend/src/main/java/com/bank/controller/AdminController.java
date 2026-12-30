package com.bank.controller;

import com.bank.dto.CustomerUpdate;
import com.bank.dto.StatusChange;
import com.bank.dto.AdjustmentRequest;
import com.bank.dto.ReversalRequest;
import com.bank.exception.ApiException;
import com.bank.repository.AdminRepository;
import com.bank.service.impl.AdminService;
import com.bank.service.impl.LedgerAdminService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;

/** URL security restricts every route here to ROLE_ADMIN. */
@RestController
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final AdminService service;
    private final AdminRepository admin;
    private final LedgerAdminService ledgerAdmin;

    public AdminController(AdminService service, AdminRepository admin, LedgerAdminService ledgerAdmin) {
        this.service = service;
        this.admin = admin;
        this.ledgerAdmin = ledgerAdmin;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() { return service.dashboard(); }

    @GetMapping("/customers")
    public List<Map<String, Object>> customers(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page) {
        return admin.search(q.trim(), Math.max(page, 0));
    }
    @GetMapping("/customers/{id}")
    public List<Map<String, Object>> customer(@PathVariable long id) {
        var rows = admin.customer(id);
        if (rows.isEmpty()) throw new ApiException(404, "NOT_FOUND", "Customer not found");
        return rows;
    }
    @PutMapping("/customers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(@AuthenticationPrincipal Jwt jwt, @PathVariable long id, @Valid @RequestBody CustomerUpdate r) {
        service.update(Long.parseLong(jwt.getSubject()), id, r);
    }
    @PatchMapping("/accounts/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void status(@AuthenticationPrincipal Jwt jwt, @PathVariable long id, @Valid @RequestBody StatusChange r) {
        service.changeStatus(Long.parseLong(jwt.getSubject()), id, r);
    }
    @GetMapping("/audit-logs")
    public List<Map<String, Object>> audit(@RequestParam(defaultValue = "0") int page) {
        return admin.auditLogs(Math.max(page, 0));
    }
    @GetMapping("/transactions")
    public List<Map<String, Object>> transactions(@RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) String type, @RequestParam(defaultValue = "0") int page) {
        return admin.transactions(q.trim(), type == null ? null : type.toUpperCase(), Math.max(page, 0));
    }
    @PostMapping("/accounts/{id}/adjustments")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> adjust(@AuthenticationPrincipal Jwt jwt, @PathVariable long id, @Valid @RequestBody AdjustmentRequest request) {
        return ledgerAdmin.adjust(Long.parseLong(jwt.getSubject()), id, request.amount(), request.direction().toUpperCase(), request.reason().trim());
    }
    @PostMapping("/transactions/{reference}/reversal")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> reverse(@AuthenticationPrincipal Jwt jwt, @PathVariable String reference, @Valid @RequestBody ReversalRequest request) {
        return ledgerAdmin.reverse(Long.parseLong(jwt.getSubject()), reference, request.reason().trim());
    }
    @GetMapping("/reconciliation")
    public Map<String, Object> reconcile() { return ledgerAdmin.reconcile(); }
}
