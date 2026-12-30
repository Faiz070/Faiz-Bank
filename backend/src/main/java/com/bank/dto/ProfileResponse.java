package com.bank.dto;

import java.time.LocalDate;
import java.util.List;

public record ProfileResponse(String fullName, String email, String mobile, String address,
        LocalDate dateOfBirth, long version, List<AccountSummary> accounts) {
    public record AccountSummary(String accountNumber, String type, String status, String createdAt) {}
}
