package com.bank.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity @Table(name = "refresh_tokens")
public class RefreshToken {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id") private AppUser user;
    @JdbcTypeCode(SqlTypes.CHAR) @Column(length = 64) private String tokenHash;
    @JdbcTypeCode(SqlTypes.CHAR) @Column(length = 36) private String familyId;
    private LocalDateTime expiresAt;
    private LocalDateTime revokedAt;

    protected RefreshToken() {}
    public RefreshToken(AppUser user, String tokenHash, String familyId, LocalDateTime expiresAt) {
        this.user = user;
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.expiresAt = expiresAt;
    }
    public AppUser getUser() { return user; }
    public String getFamilyId() { return familyId; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public boolean isRevoked() { return revokedAt != null; }
    public void revoke(LocalDateTime now) { revokedAt = now; }
}
