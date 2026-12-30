package com.bank.controller;

import com.bank.exception.ApiException;
import com.bank.repository.LedgerRepository;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/notifications")
public class NotificationController {
    private final LedgerRepository ledger;
    public NotificationController(LedgerRepository ledger) { this.ledger = ledger; }
    @GetMapping
    public List<Map<String, Object>> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "0") int page) {
        if (page < 0 || page > 100_000) throw new ApiException(400, "INVALID_PAGE", "Page must be nonnegative");
        return ledger.notifications(Long.parseLong(jwt.getSubject()), page);
    }
    @PatchMapping("/{id}/read")
    public void read(@AuthenticationPrincipal Jwt jwt, @PathVariable long id) {
        if (id < 1 || ledger.markNotificationRead(Long.parseLong(jwt.getSubject()), id) == 0)
            throw new ApiException(404, "NOT_FOUND", "Notification not found");
    }
}
