package com.bank.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class RateLimitFilter extends OncePerRequestFilter {
    private final RateLimiter limiter;

    public RateLimitFilter(RateLimiter limiter) { this.limiter = limiter; }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var path = request.getServletPath();
        int limit = 0;
        var window = Duration.ofMinutes(1);
        if ("POST".equals(request.getMethod())) {
            if (path.equals("/api/v1/auth/login")) limit = 10;
            else if (path.equals("/api/v1/auth/register")) limit = 5;
            else if (path.equals("/api/v1/auth/forgot-password") || path.equals("/api/v1/auth/reset-password")) {
                limit = 5;
                window = Duration.ofMinutes(15);
            } else if (path.startsWith("/api/v1/transactions/") || path.equals("/api/v1/transfers")) limit = 30;
        }
        if (limit > 0 && !limiter.allow(path + ":" + request.getRemoteAddr(), limit, window)) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(window.toSeconds()));
            response.setContentType("application/json");
            response.getWriter().write("{\"status\":429,\"code\":\"RATE_LIMITED\",\"message\":\"Too many requests. Try again later\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
