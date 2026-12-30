package com.bank.service.impl;

import com.bank.dto.Session;
import com.bank.entity.AppUser;
import com.bank.entity.RefreshToken;
import com.bank.repository.RefreshTokenRepository;
import com.bank.security.TokenService;
import com.bank.service.RefreshTokenService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RefreshTokenServiceImpl implements RefreshTokenService {
    public static final Duration LIFETIME = Duration.ofDays(7);
    private final RefreshTokenRepository repository;
    private final TokenService tokens;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenServiceImpl(RefreshTokenRepository repository, TokenService tokens) {
        this.repository = repository;
        this.tokens = tokens;
    }

    @Override
    @Transactional
    public String start(AppUser user) {
        return create(user, UUID.randomUUID().toString(), now().plus(LIFETIME));
    }

    // noRollbackFor keeps the family revocation when a reused token is rejected
    @Override
    @Transactional(noRollbackFor = BadCredentialsException.class)
    public Session rotate(String token) {
        var current = repository.findForUpdate(hash(token))
                .orElseThrow(() -> new BadCredentialsException("unknown token"));
        var now = now();
        if (current.isRevoked()) {
            repository.revokeFamily(current.getFamilyId(), now);
            throw new BadCredentialsException("token reused");
        }
        if (!current.getExpiresAt().isAfter(now) || !current.getUser().isEnabled())
            throw new BadCredentialsException("session ended");
        current.revoke(now);
        var next = create(current.getUser(), current.getFamilyId(), current.getExpiresAt());
        return new Session(tokens.issue(current.getUser()), next);
    }

    @Override
    @Transactional
    public void revoke(String token) {
        repository.findForUpdate(hash(token))
                .ifPresent(t -> repository.revokeFamily(t.getFamilyId(), now()));
    }

    private String create(AppUser user, String familyId, LocalDateTime expiresAt) {
        var bytes = new byte[32];
        random.nextBytes(bytes);
        var token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.save(new RefreshToken(user, hash(token), familyId, expiresAt));
        return token;
    }

    private static String hash(String token) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }
}
