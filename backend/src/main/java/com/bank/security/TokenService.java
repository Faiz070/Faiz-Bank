package com.bank.security;

import com.bank.dto.LoginResponse;
import com.bank.entity.AppUser;
import com.bank.entity.Role;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

@Component
public class TokenService {
    private final JwtEncoder encoder;
    private final Duration ttl;

    public TokenService(JwtEncoder encoder, @Value("${app.jwt.ttl}") Duration ttl) {
        this.encoder = encoder;
        this.ttl = ttl;
    }
    public LoginResponse issue(AppUser user) {
        var roles = user.getRoles().stream().map(Role::getName).toList();
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer("bank").subject(user.getId().toString())
                .issuedAt(now).expiresAt(now.plus(ttl)).claim("roles", roles).build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        var token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new LoginResponse(token, ttl.toSeconds(), roles);
    }
}
