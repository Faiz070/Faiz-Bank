package com.bank.security;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Component;

@Component
public class RateLimiter {
    private static final DefaultRedisScript<Long> SCRIPT = new DefaultRedisScript<>(
            "local n = redis.call('INCR', KEYS[1]) if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end return n", Long.class);
    private record Window(long id, int count) {}
    private final StringRedisTemplate redis;
    private final Map<String, Window> local = new ConcurrentHashMap<>();

    public RateLimiter(StringRedisTemplate redis) { this.redis = redis; }

    public boolean allow(String key, int limit, Duration window) {
        try {
            Long count = redis.execute(SCRIPT, List.of("rate:" + key), String.valueOf(window.toMillis()));
            return count != null && count <= limit;
        } catch (DataAccessException e) {
            // Redis is down: stricter limit held in this instance only
            long id = System.currentTimeMillis() / window.toMillis();
            if (local.size() > 10_000) local.clear();
            var current = local.merge(key, new Window(id, 1),
                    (old, fresh) -> old.id() == id ? new Window(id, old.count() + 1) : fresh);
            return current.count() <= Math.max(1, limit / 2);
        }
    }
}
