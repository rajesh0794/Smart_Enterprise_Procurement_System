package com.eps.service.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RegisterRequest;
import com.eps.entity.organization.Organization;
import com.eps.entity.organization.Role;
import com.eps.entity.organization.User;
import com.eps.entity.supplier.Supplier;
import com.eps.repository.organization.OrganizationRepository;
import com.eps.repository.organization.RoleRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.supplier.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final RoleRepository roleRepository;
    private final SupplierRepository supplierRepository;

    @Override
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists.");
        }

        Organization organization = organizationRepository
                .findByOrganizationCode("ABC001")
                .or(() -> organizationRepository.findByOrganizationCode("EPS001"))
                .orElseThrow(() -> new RuntimeException("Default organization not found."));

        Role role;
        if (request.getRoleId() != null) {
            role = roleRepository.findById(request.getRoleId())
                    .orElseThrow(() -> new RuntimeException("Role not found with id: " + request.getRoleId()));
        } else {
            role = roleRepository
                    .findByRoleName("EMPLOYEE")
                .orElseGet(() -> roleRepository.save(Role.builder()
                    .roleName("EMPLOYEE")
                    .description("Standard employee")
                    .build()));
        }

        User user = new User();
        user.setFirstName(request.getFullName());
        user.setLastName("");
        user.setEmail(request.getEmail());
        user.setPassword(request.getPassword());
        user.setStatus("ACTIVE");
        user.setOrganization(organization);
        user.setRole(role);

        userRepository.save(user);

        return buildAuthResponse(user, "Registration Successful");
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email does not exist."));

        if (!user.getPassword().equals(request.getPassword())) {
            throw new RuntimeException("Invalid password.");
        }

        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return buildAuthResponse(user, "Login Successful");
    }

    @Override
    public AuthResponse authenticateAdmin(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email does not exist."));

        if (user.getRole() == null || !"ADMIN".equalsIgnoreCase(user.getRole().getRoleName())) {
            throw new RuntimeException("Admin credentials required.");
        }

        if (!user.getPassword().equals(request.getPassword())) {
            throw new RuntimeException("Invalid password.");
        }

        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return buildAuthResponse(user, "Admin login successful");
    }

    @Override
    public AuthResponse authenticateSupplier(LoginRequest request) {
        Supplier supplier = supplierRepository.findByEmailIgnoreCase(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Supplier email does not exist."));

        if (!"ACTIVE".equalsIgnoreCase(supplier.getStatus())) {
            throw new RuntimeException("Supplier account is inactive.");
        }

        if (supplier.getPassword() == null || !supplier.getPassword().equals(request.getPassword())) {
            throw new RuntimeException("Invalid supplier password.");
        }

        return new AuthResponse(
                String.format("%03d", supplier.getSupplierId()),
                supplier.getSupplierName(),
                supplier.getEmail(),
                "SUPPLIER",
                "Supplier login successful"
        );
    }

    private AuthResponse buildAuthResponse(User user, String message) {
        return new AuthResponse(
                String.format("%03d", user.getUserId()),
                user.getFirstName(),
                user.getEmail(),
                user.getRole() != null ? user.getRole().getRoleName() : null,
                message
        );
    }
}
