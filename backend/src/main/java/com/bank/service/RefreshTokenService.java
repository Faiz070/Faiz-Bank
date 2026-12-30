package com.bank.service;

import com.bank.dto.Session;
import com.bank.entity.AppUser;

public interface RefreshTokenService {
    String start(AppUser user);
    Session rotate(String token);
    void revoke(String token);
}
