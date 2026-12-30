package com.bank.service.impl;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.bank.entity.RefreshToken;
import com.bank.repository.RefreshTokenRepository;
import com.bank.security.TokenService;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;

class RefreshTokenServiceImplTest {
    private final RefreshTokenRepository repository = mock(RefreshTokenRepository.class);
    private final RefreshTokenServiceImpl service = new RefreshTokenServiceImpl(repository, mock(TokenService.class));

    @Test
    void reusedTokenRevokesItsFamily() {
        var old = new RefreshToken(null, "hash", "family", LocalDateTime.now().plusDays(1));
        old.revoke(LocalDateTime.now());
        when(repository.findForUpdate(anyString())).thenReturn(Optional.of(old));

        assertThrows(BadCredentialsException.class, () -> service.rotate("stolen"));

        verify(repository).revokeFamily(eq("family"), any());
        verify(repository, never()).save(any());
    }
}
