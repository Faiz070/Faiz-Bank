package com.bank.service.impl;

import com.bank.dto.*;
import com.bank.entity.*;
import com.bank.exception.ApiException;
import com.bank.repository.*;
import com.bank.security.TokenService;
import com.bank.service.AuthService;
import com.bank.service.RefreshTokenService;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Locale;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {
    private final UserRepository users;
    private final RoleRepository roles;
    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final TokenService tokens;
    private final RefreshTokenService refreshTokens;
    private final SecureRandom random = new SecureRandom();
    private final String dummyHash;

    public AuthServiceImpl(UserRepository users, RoleRepository roles, CustomerRepository customers,
            AccountRepository accounts, PasswordEncoder passwords, TokenService tokens,
            RefreshTokenService refreshTokens) {
        this.refreshTokens = refreshTokens;
        this.users = users;
        this.roles = roles;
        this.customers = customers;
        this.accounts = accounts;
        this.passwords = passwords;
        this.tokens = tokens;
        this.dummyHash = passwords.encode("timing-equalisation-only");
    }

    @Override
    @Transactional
    public RegisterResponse register(RegisterRequest r) {
        if (!r.password().equals(r.confirmPassword()))
            throw new ApiException(400, "PASSWORD_MISMATCH", "Passwords do not match");
        if (r.dateOfBirth().isAfter(LocalDate.now().minusYears(18)))
            throw new ApiException(422, "UNDERAGE", "You must be at least 18");
        var email = normalise(r.email());
        if (users.existsByEmail(email) || customers.existsByMobile(r.mobile()))
            throw new ApiException(409, "CONFLICT", "These details cannot be used");
        var role = roles.findByName("ROLE_CUSTOMER").orElseThrow();
        var user = users.save(new AppUser(email, passwords.encode(r.password()), role));
        var customer = customers.save(new Customer(user, r.fullName().trim(), r.dateOfBirth(), r.mobile(), r.address().trim()));
        var account = accounts.save(new Account(newAccountNumber(), customer, r.accountType()));
        return new RegisterResponse(customer.getFullName(), account.getAccountNumber());
    }

    @Override
    @Transactional(noRollbackFor = BadCredentialsException.class)
    public Session login(LoginRequest r) {
        var user = users.findForLogin(normalise(r.email())).orElse(null);
        boolean matches = passwords.matches(r.password(), user == null ? dummyHash : user.getPasswordHash());
        var now = LocalDateTime.now(ZoneOffset.UTC);
        if (user == null || !user.isEnabled() || user.isLocked(now)) throw new BadCredentialsException("rejected");
        if (!matches) {
            user.recordFailure(now);
            throw new BadCredentialsException("rejected");
        }
        user.recordSuccess();
        return new Session(tokens.issue(user), refreshTokens.start(user));
    }

    private static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String newAccountNumber() {
        String number;
        do {
            number = String.valueOf(random.nextLong(100_000_000_000L, 1_000_000_000_000L));
        } while (accounts.existsByAccountNumber(number));
        return number;
    }
}
