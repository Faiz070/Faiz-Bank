package com.bank.dto;

import com.bank.entity.AccountStatus;
import jakarta.validation.constraints.*;

public record StatusChange(@NotNull AccountStatus status, @NotBlank @Size(max = 200) String reason) {}
