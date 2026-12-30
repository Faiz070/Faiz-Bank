package com.bank.service;

import com.bank.dto.CustomerUpdate;
import com.bank.dto.PasswordChange;
import com.bank.dto.ProfileResponse;

public interface CustomerService {
    ProfileResponse profile(Long userId);
    void update(Long userId, CustomerUpdate request);
    void changePassword(Long userId, PasswordChange request);
}
