package com.bank.dto;

/** The refresh token goes into a cookie and is never part of a response body. */
public record Session(LoginResponse body, String refreshToken) {}
