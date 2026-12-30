package com.bank.dto;

import jakarta.validation.constraints.*;

public record ResetPassword(@NotBlank @Size(max = 100) String token, @NotNull @Size(min = 12, max = 128) String newPassword) {}
