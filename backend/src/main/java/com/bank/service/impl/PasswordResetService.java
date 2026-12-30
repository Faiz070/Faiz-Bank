package com.bank.service.impl;

import com.bank.exception.ApiException;
import com.bank.repository.RefreshTokenRepository;
import com.bank.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PasswordResetService {
    private final JdbcClient db;
    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwords;
    private final JavaMailSender mail;
    private final String frontendUrl;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(JdbcClient db, UserRepository users, RefreshTokenRepository refreshTokens,
            PasswordEncoder passwords, JavaMailSender mail,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.db = db;
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwords = passwords;
        this.mail = mail;
        this.frontendUrl = frontendUrl;
    }

    // asynchronous, so response time does not reveal whether the email is registered
    @Async
    @Transactional
    public void request(String email) {
        var address = email.trim().toLowerCase(Locale.ROOT);
        var userId = db.sql("select id from users where email = ? and enabled").param(address).query(Long.class).optional();
        if (userId.isEmpty()) return;
        var bytes = new byte[32];
        random.nextBytes(bytes);
        var token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        db.sql("insert into password_reset_tokens (user_id, token_hash, expires_at) values (?,?,?)")
                .params(userId.get(), hash(token), now().plusMinutes(30)).update();
        var message = new SimpleMailMessage();
        message.setFrom("no-reply@bank.local");
        message.setTo(address);
        message.setSubject("Password reset");
        message.setText("Use this link within 30 minutes: " + frontendUrl + "/#reset=" + token);
        mail.send(message);
    }

    @Transactional
    public void reset(String token, String newPassword) {
        var userId = db.sql("select user_id from password_reset_tokens where token_hash = ? and used_at is null and expires_at > ? for update")
                .params(hash(token), now()).query(Long.class).optional()
                .orElseThrow(() -> new ApiException(400, "INVALID_TOKEN", "This reset link is invalid or has expired"));
        var user = users.findForUpdate(userId).orElseThrow();
        user.changePassword(passwords.encode(newPassword));
        user.recordSuccess();
        db.sql("update password_reset_tokens set used_at = ? where user_id = ? and used_at is null").params(now(), userId).update();
        refreshTokens.revokeAll(userId, now());
    }

    private static LocalDateTime now() { return LocalDateTime.now(ZoneOffset.UTC); }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
