package com.eps.service.auth;

import com.eps.dto.auth.RefreshTokenRequest;
import com.eps.dto.auth.RegisterRequest;
import com.eps.entity.auth.RefreshToken;
import com.eps.entity.organization.Organization;
import com.eps.entity.organization.Role;
import com.eps.entity.organization.User;
import com.eps.exception.BusinessRuleException;
import com.eps.exception.UnauthorizedException;
import com.eps.repository.auth.RefreshTokenRepository;
import com.eps.repository.organization.OrganizationRepository;
import com.eps.repository.organization.RoleRepository;
import com.eps.repository.organization.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock UserRepository users;
    @Mock OrganizationRepository organizations;
    @Mock RoleRepository roles;
    @Mock RefreshTokenRepository tokens;
    @InjectMocks AuthServiceImpl auth;

    @Test
    void selfRegistrationCannotChooseAnotherRole() {
        RegisterRequest request = new RegisterRequest();
        request.setFullName("Test User");
        request.setEmail("test@example.org");
        request.setPassword("test-only");
        request.setRoleId(9L);
        when(organizations.findByOrganizationCode("ABC001")).thenReturn(Optional.of(new Organization()));
        when(roles.findByRoleName("EMPLOYEE")).thenReturn(Optional.of(Role.builder().roleId(1L).build()));

        assertThrows(BusinessRuleException.class, () -> auth.register(request));
        verify(users, never()).save(any());
    }

    @Test
    void passwordChangeRequiresCurrentPassword() {
        when(users.findById(1L)).thenReturn(Optional.of(new User()));
        assertThrows(UnauthorizedException.class, () -> auth.changePassword(1L, " ", "replacement"));
        verify(users, never()).save(any());
    }

    @Test
    void inactiveUserCannotRenewSession() {
        RefreshTokenRequest request = new RefreshTokenRequest();
        request.setRefreshToken("old");
        RefreshToken token = RefreshToken.builder().subjectType("USER").subjectEmail("test@example.org")
                .expiresAt(LocalDateTime.now().plusHours(1)).revoked(false).build();
        when(tokens.findByToken("old")).thenReturn(Optional.of(token));
        when(users.findByEmailIgnoreCase(token.getSubjectEmail()))
                .thenReturn(Optional.of(User.builder().status("INACTIVE").build()));

        assertThrows(UnauthorizedException.class, () -> auth.refreshAccessToken(request));
        assertTrue(token.getRevoked());
    }
}
