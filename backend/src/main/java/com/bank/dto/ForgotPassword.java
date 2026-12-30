package com.bank.dto;

import jakarta.validation.constraints.*;

public record ForgotPassword(@NotBlank @Email @Size(max = 254) String email) {}
