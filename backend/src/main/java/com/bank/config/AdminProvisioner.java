package com.bank.config;

import com.bank.entity.AppUser;
import com.bank.repository.RoleRepository;
import com.bank.repository.UserRepository;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates the admin once, only when both environment variables are set. */
@Component
public class AdminProvisioner implements ApplicationRunner {
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwords;
    private final String email;
    private final String password;

    public AdminProvisioner(UserRepository users, RoleRepository roles, PasswordEncoder passwords,
            @Value("${app.admin.email}") String email, @Value("${app.admin.password}") String password) {
        this.users = users;
        this.roles = roles;
        this.passwords = passwords;
        this.email = email.trim().toLowerCase(Locale.ROOT);
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email.isEmpty() || password.isEmpty() || users.existsByEmail(email)) return;
        if (password.length() < 12) throw new IllegalStateException("ADMIN_PASSWORD needs 12 or more characters");
        users.save(new AppUser(email, passwords.encode(password), roles.findByName("ROLE_ADMIN").orElseThrow()));
    }
}
