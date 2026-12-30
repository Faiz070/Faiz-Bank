package com.bank.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity @Table(name = "users")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String email;
    private String passwordHash;
    private boolean enabled = true;
    private int failedAttempts;
    private LocalDateTime lockedUntil;
    @ManyToMany
    @JoinTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"), inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    protected AppUser() {}
    public AppUser(String email, String passwordHash, Role role) {
        this.email = email;
        this.passwordHash = passwordHash;
        roles.add(role);
    }
    public void changePassword(String hash) { this.passwordHash = hash; }
    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Set<Role> getRoles() { return roles; }
    public boolean isEnabled() { return enabled; }
    public boolean isLocked(LocalDateTime now) { return lockedUntil != null && lockedUntil.isAfter(now); }
    public void recordFailure(LocalDateTime now) {
        if (++failedAttempts >= 5) {
            lockedUntil = now.plusMinutes(15);
            failedAttempts = 0;
        }
    }
    public void recordSuccess() { failedAttempts = 0; lockedUntil = null; }
}
