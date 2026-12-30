package com.bank.dto;

import jakarta.validation.constraints.*;

public record LoginRequest(@NotBlank @Size(max = 254) String email, @NotBlank @Size(max = 128) String password) {}
