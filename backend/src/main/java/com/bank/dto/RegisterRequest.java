package com.bank.dto;

import com.bank.entity.AccountType;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record RegisterRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotNull @Past LocalDate dateOfBirth,
        @NotBlank @Email @Size(max = 254) String email,
        @NotNull @Pattern(regexp = "^\\+?[1-9]\\d{9,14}$") String mobile,
        @NotBlank @Size(max = 500) String address,
        @NotNull @Size(min = 12, max = 128) String password,
        @NotNull String confirmPassword,
        @NotNull AccountType accountType) {}
