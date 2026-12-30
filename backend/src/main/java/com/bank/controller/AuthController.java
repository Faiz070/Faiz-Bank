package com.bank.controller;

import com.bank.dto.*;
import com.bank.service.AuthService;
import com.bank.service.RefreshTokenService;
import com.bank.service.impl.RefreshTokenServiceImpl;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String COOKIE = "refresh_token";
    private final AuthService auth;
    private final RefreshTokenService refreshTokens;
    private final boolean secureCookie;

    public AuthController(AuthService auth, RefreshTokenService refreshTokens,
            @Value("${app.cookie.secure:true}") boolean secureCookie) {
        this.auth = auth;
        this.refreshTokens = refreshTokens;
        this.secureCookie = secureCookie;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(@Valid @RequestBody RegisterRequest request) {
        return auth.register(request);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request, CsrfToken csrf) {
        csrf.getToken(); // writes the XSRF-TOKEN cookie
        return respond(auth.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refresh(
            @CookieValue(name = COOKIE, required = false) String token, CsrfToken csrf) {
        if (token == null) throw new BadCredentialsException("no token");
        csrf.getToken();
        return respond(refreshTokens.rotate(token));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = COOKIE, required = false) String token) {
        if (token != null) refreshTokens.revoke(token);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO)).build();
    }

    private ResponseEntity<LoginResponse> respond(Session session) {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie(session.refreshToken(), RefreshTokenServiceImpl.LIFETIME))
                .body(session.body());
    }

    private String cookie(String value, Duration maxAge) {
        return ResponseCookie.from(COOKIE, value).httpOnly(true).secure(secureCookie)
                .sameSite("Strict").path("/api/v1/auth").maxAge(maxAge).build().toString();
    }
}
