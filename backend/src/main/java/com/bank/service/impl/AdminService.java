package com.bank.service.impl;

import com.bank.dto.CustomerUpdate;
import com.bank.dto.StatusChange;
import com.bank.entity.AccountStatus;
import com.bank.exception.ApiException;
import com.bank.repository.AdminRepository;
import com.bank.repository.LedgerRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;

@Service
@PreAuthorize("hasRole('ADMIN')")
public class AdminService {
    private final AdminRepository admin;
    private final LedgerRepository ledger;

    public AdminService(AdminRepository admin, LedgerRepository ledger) {
        this.admin = admin;
        this.ledger = ledger;
    }

    @Transactional
    @CacheEvict(cacheNames = "adminDashboard", allEntries = true)
    public void update(long actor, long customerId, CustomerUpdate request) {
        if (admin.update(customerId, request) == 0)
            throw new ApiException(409, "STALE", "Record changed or not found. Reload and try again");
        admin.audit(actor, "CUSTOMER_UPDATE", "CUSTOMER", customerId, "Profile fields updated");
    }

    @Transactional
    @CacheEvict(cacheNames = "adminDashboard", allEntries = true)
    public void changeStatus(long actor, long accountId, StatusChange request) {
        var account = ledger.lock(accountId);
        if (account.balance() == null || "CLOSED".equals(account.status()))
            throw new ApiException(422, "NOT_ALLOWED", "This account cannot be changed");
        if (request.status() == AccountStatus.CLOSED && account.balance().signum() != 0)
            throw new ApiException(422, "BALANCE_NOT_ZERO", "Only an empty account can be closed");
        admin.setStatus(accountId, request.status().name());
        admin.audit(actor, "STATUS_" + request.status(), "ACCOUNT", accountId, request.reason());
    }

    @Cacheable(cacheNames = "adminDashboard")
    public java.util.Map<String, Object> dashboard() { return admin.dashboard(); }
}
