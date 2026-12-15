package com.eps.service.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RefreshTokenRequest;
import com.eps.dto.auth.RegisterRequest;
import com.eps.entity.auth.RefreshToken;
import com.eps.entity.organization.Organization;
import com.eps.entity.organization.Role;
import com.eps.entity.organization.User;
import com.eps.entity.supplier.Supplier;
import com.eps.exception.AccountLockedException;
import com.eps.exception.BusinessRuleException;
import com.eps.exception.UnauthorizedException;
import com.eps.repository.auth.RefreshTokenRepository;
import com.eps.repository.organization.OrganizationRepository;
import com.eps.repository.organization.RoleRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthServiceImpl implements AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final RoleRepository roleRepository;
    private final SupplierRepository supplierRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${eps.security.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    @Override
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.getEmail());
        String fullName = request.getFullName() == null ? "" : request.getFullName().trim();
        if (email.isEmpty() || request.getPassword() == null || request.getPassword().isBlank() || fullName.isEmpty()) {
            throw new BusinessRuleException("Full name, email, and password are required.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Email already exists.");
        }

        Organization organization = organizationRepository
                .findByOrganizationCode("ABC001")
                .or(() -> organizationRepository.findByOrganizationCode("EPS001"))
                .or(() -> organizationRepository.findAll().stream().findFirst())
                .orElseThrow(() -> new BusinessRuleException("Default organization not found."));

        Role role;
        if (request.getRoleId() != null) {
            role = roleRepository.findById(request.getRoleId())
                    .orElseThrow(() -> new BusinessRuleException("Role not found with id: " + request.getRoleId()));
        } else {
            role = roleRepository
                    .findByRoleName("EMPLOYEE")
                    .orElseGet(() -> roleRepository.save(Role.builder()
                            .roleName("EMPLOYEE")
                            .description("Standard employee")
                            .build()));
        }

        String[] nameParts = fullName.split("\\s+", 2);
        User user = new User();
        user.setFirstName(nameParts[0]);
        user.setLastName(nameParts.length > 1 ? nameParts[1] : "");
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setStatus("ACTIVE");
        user.setFailedAttempts(0);
        user.setOrganization(organization);
        user.setRole(role);

        userRepository.save(user);

        return issueUserTokens(user, "Registration Successful");
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        verifyUserAccountActiveAndUnlocked(user);
        verifyAndUpgradePassword(user, request.getPassword());

        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return issueUserTokens(user, "Login Successful");
    }

    @Override
    public AuthResponse authenticateAdmin(LoginRequest request) {
        String email = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        String roleName = user.getRole() != null ? user.getRole().getRoleName() : "";
        if (!"ADMIN".equalsIgnoreCase(roleName) && !"SUPER_ADMIN".equalsIgnoreCase(roleName)) {
            throw new UnauthorizedException("Administrator credentials required.");
        }

        verifyUserAccountActiveAndUnlocked(user);
        verifyAndUpgradePassword(user, request.getPassword());

        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return issueUserTokens(user, "Admin login successful");
    }

    @Override
    public AuthResponse authenticateSupplier(LoginRequest request) {
        String email = normalizeEmail(request.getEmail());
        Supplier supplier = supplierRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Supplier email does not exist."));

        if (!"ACTIVE".equalsIgnoreCase(supplier.getStatus())) {
            throw new UnauthorizedException("Supplier account is inactive.");
        }
        if (supplier.getLockedUntil() != null && supplier.getLockedUntil().isAfter(LocalDateTime.now())) {
            throw new AccountLockedException("Supplier account temporarily locked due to failed attempts. Try again later.");
        }

        if (!matchesPassword(request.getPassword(), supplier.getPassword())) {
            int nextAttempts = (supplier.getFailedAttempts() == null ? 0 : supplier.getFailedAttempts()) + 1;
            supplier.setFailedAttempts(nextAttempts);
            if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                supplier.setLockedUntil(LocalDateTime.now().plusMinutes(LOCK_MINUTES));
            }
            supplierRepository.save(supplier);
            throw new UnauthorizedException("Invalid supplier password.");
        }

        if (supplier.getPassword() != null && !isBcrypt(supplier.getPassword())) {
            supplier.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        supplier.setFailedAttempts(0);
        supplier.setLockedUntil(null);
        supplierRepository.save(supplier);

        String accessToken = jwtService.generateAccessToken(
                supplier.getEmail(),
                "SUPPLIER",
                supplier.getSupplierId(),
                "SUPPLIER"
        );
        String refreshToken = createRefreshToken(supplier.getEmail(), "SUPPLIER", "SUPPLIER");

        AuthResponse response = new AuthResponse(
                String.format("%03d", supplier.getSupplierId()),
                supplier.getSupplierName(),
                supplier.getEmail(),
                "SUPPLIER",
                "Supplier login successful"
        );
        response.setAccessToken(accessToken);
        response.setToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setExpiresInMs(jwtService.getAccessExpirationMs());
        return response;
    }

    @Override
    public AuthResponse refreshAccessToken(RefreshTokenRequest request) {
        RefreshToken existing = refreshTokenRepository.findByToken(request.getRefreshToken())
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token."));

        if (Boolean.TRUE.equals(existing.getRevoked()) || existing.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new UnauthorizedException("Refresh token expired or revoked.");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        if ("SUPPLIER".equalsIgnoreCase(existing.getSubjectType())) {
            Supplier supplier = supplierRepository.findByEmailIgnoreCase(existing.getSubjectEmail())
                    .orElseThrow(() -> new UnauthorizedException("Supplier not found."));
            String accessToken = jwtService.generateAccessToken(supplier.getEmail(), "SUPPLIER", supplier.getSupplierId(), "SUPPLIER");
            String nextRefresh = createRefreshToken(supplier.getEmail(), "SUPPLIER", "SUPPLIER");
            AuthResponse res = new AuthResponse(
                    String.format("%03d", supplier.getSupplierId()),
                    supplier.getSupplierName(),
                    supplier.getEmail(),
                    "SUPPLIER",
                    "Token refreshed"
            );
            res.setAccessToken(accessToken);
            res.setToken(accessToken);
            res.setRefreshToken(nextRefresh);
            res.setExpiresInMs(jwtService.getAccessExpirationMs());
            return res;
        }

        User user = userRepository.findByEmailIgnoreCase(existing.getSubjectEmail())
                .orElseThrow(() -> new UnauthorizedException("User not found."));
        return issueUserTokens(user, "Token refreshed");
    }

    @Override
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByToken(refreshToken).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    private void verifyUserAccountActiveAndUnlocked(User user) {
        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new UnauthorizedException("User account is inactive.");
        }
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(LocalDateTime.now())) {
            throw new AccountLockedException("Account temporarily locked after 5 failed attempts. Try again in 15 minutes.");
        }
    }

    private void verifyAndUpgradePassword(User user, String rawPassword) {
        if (!matchesPassword(rawPassword, user.getPassword())) {
            int nextAttempts = (user.getFailedAttempts() == null ? 0 : user.getFailedAttempts()) + 1;
            user.setFailedAttempts(nextAttempts);
            if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(LocalDateTime.now().plusMinutes(LOCK_MINUTES));
            }
            userRepository.save(user);
            throw new UnauthorizedException("Invalid email or password.");
        }
        if (user.getPassword() != null && !isBcrypt(user.getPassword())) {
            user.setPassword(passwordEncoder.encode(rawPassword));
        }
    }

    private boolean matchesPassword(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        if (isBcrypt(storedPassword)) {
            return passwordEncoder.matches(rawPassword, storedPassword);
        }
        return Objects.equals(rawPassword, storedPassword);
    }

    private boolean isBcrypt(String value) {
        return value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$");
    }

    private AuthResponse issueUserTokens(User user, String message) {
        String roleName = user.getRole() != null ? user.getRole().getRoleName() : "EMPLOYEE";
        String accessToken = jwtService.generateAccessToken(user.getEmail(), roleName, user.getUserId(), "USER");
        String refreshToken = createRefreshToken(user.getEmail(), "USER", roleName);

        String fullName = user.getLastName() != null && !user.getLastName().isBlank()
                ? user.getFirstName() + " " + user.getLastName()
                : user.getFirstName();

        AuthResponse response = new AuthResponse(
                String.format("%03d", user.getUserId()),
                fullName,
                user.getEmail(),
                roleName,
                message
        );
        response.setAccessToken(accessToken);
        response.setToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setExpiresInMs(jwtService.getAccessExpirationMs());
        if (user.getDepartment() != null) {
            response.setDepartmentId(user.getDepartment().getDepartmentId());
            response.setDepartmentName(user.getDepartment().getDepartmentName());
        }
        return response;
    }

    private String createRefreshToken(String email, String subjectType, String roleName) {
        String tokenValue = UUID.randomUUID() + "-" + UUID.randomUUID();
        RefreshToken refreshToken = RefreshToken.builder()
                .token(tokenValue)
                .subjectEmail(email)
                .subjectType(subjectType)
                .roleName(roleName)
                .expiresAt(LocalDateTime.now().plusSeconds(Math.max(60, refreshExpirationMs / 1000)))
                .revoked(false)
                .build();
        refreshTokenRepository.save(refreshToken);
        return tokenValue;
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim();
    }
}
