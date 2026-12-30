package com.bank.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record MoneyRequest(@NotBlank String accountNumber, String toAccountNumber,
        @NotNull @DecimalMin("0.01") @DecimalMax("100000.00") @Digits(integer = 12, fraction = 2) BigDecimal amount) {}
