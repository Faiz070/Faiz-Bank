package com.bank.service;

import com.bank.dto.*;

public interface AuthService {
    RegisterResponse register(RegisterRequest request);
    Session login(LoginRequest request);
}
