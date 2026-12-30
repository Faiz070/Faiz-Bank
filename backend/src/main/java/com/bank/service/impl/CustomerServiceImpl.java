package com.bank.service.impl;

import com.bank.dto.CustomerUpdate;
import com.bank.dto.PasswordChange;
import com.bank.dto.ProfileResponse;
import com.bank.repository.RefreshTokenRepository;
import com.bank.repository.UserRepository;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.bank.exception.ApiException;
import com.bank.repository.AccountRepository;
import com.bank.repository.CustomerRepository;
import com.bank.service.CustomerService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;

@Service
public class CustomerServiceImpl implements CustomerService {
    private final CustomerRepository customers;
    private final AccountRepository accounts;

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwords;

    public CustomerServiceImpl(CustomerRepository customers, AccountRepository accounts, UserRepository users,
            RefreshTokenRepository refreshTokens, PasswordEncoder passwords) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwords = passwords;
        this.customers = customers;
        this.accounts = accounts;
    }

    @Override
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "customerProfile", key = "#userId")
    public ProfileResponse profile(Long userId) {
        var c = customers.findByUserId(userId)
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Profile not found"));
        var owned = accounts.findByCustomerId(c.getId()).stream()
                .map(a -> new ProfileResponse.AccountSummary(a.getAccountNumber(), a.getType().name(), a.getStatus().name(), a.getCreatedAt() + "Z"))
                .toList();
        return new ProfileResponse(c.getFullName(), c.getUser().getEmail(), c.getMobile(), c.getAddress(), c.getDateOfBirth(), c.getVersion(), owned);
    }

    @Override
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional
    @CacheEvict(cacheNames = "customerProfile", key = "#userId")
    public void update(Long userId, CustomerUpdate r) {
        var c = customers.findByUserId(userId)
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "Profile not found"));
        if (c.getVersion() != r.version())
            throw new ApiException(409, "STALE", "Profile changed. Reload and try again");
        c.updateContact(r.fullName().trim(), r.mobile(), r.address().trim());
    }

    // noRollbackFor keeps the failed-attempt count when the current password is wrong
    @Override
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional(noRollbackFor = ApiException.class)
    public void changePassword(Long userId, PasswordChange r) {
        var user = users.findForUpdate(userId).orElseThrow();
        var now = LocalDateTime.now(ZoneOffset.UTC);
        if (user.isLocked(now))
            throw new ApiException(429, "LOCKED", "Too many attempts. Try again later");
        if (!passwords.matches(r.currentPassword(), user.getPasswordHash())) {
            user.recordFailure(now);
            throw new ApiException(400, "WRONG_PASSWORD", "Current password is incorrect");
        }
        user.recordSuccess();
        user.changePassword(passwords.encode(r.newPassword()));
        refreshTokens.revokeAll(userId, now);
    }
}
