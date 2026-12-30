package com.bank.dto;

import jakarta.validation.constraints.*;

public record CustomerUpdate(@NotBlank @Size(max = 120) String fullName,
        @NotNull @Pattern(regexp = "^\\+?[1-9]\\d{9,14}$") String mobile,
        @NotBlank @Size(max = 500) String address, @NotNull Long version) {}
