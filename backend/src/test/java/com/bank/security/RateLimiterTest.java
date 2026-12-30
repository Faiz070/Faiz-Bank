package com.bank.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;

class RateLimiterTest {
    @Test
    void stillLimitsWhenRedisIsDown() {
        var redis = mock(StringRedisTemplate.class, invocation -> {
            throw new RedisConnectionFailureException("down");
        });
        var limiter = new RateLimiter(redis);

        assertTrue(limiter.allow("k", 2, Duration.ofDays(1)));
        assertFalse(limiter.allow("k", 2, Duration.ofDays(1)));
    }
}
