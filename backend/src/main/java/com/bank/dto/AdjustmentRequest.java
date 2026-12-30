package com.bank.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record AdjustmentRequest(@NotNull BigDecimal amount, @NotBlank String direction, @NotBlank @Size(max = 255) String reason) {}
