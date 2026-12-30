package com.bank.dto;

import jakarta.validation.constraints.*;

public record PasswordChange(@NotBlank @Size(max = 128) String currentPassword,
        @NotNull @Size(min = 12, max = 128) String newPassword) {}
