package com.eps.service.organization.impl;

import com.eps.dto.organization.UserDto;
import com.eps.entity.organization.User;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.OrganizationRepository;
import com.eps.repository.organization.RoleRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.service.organization.UserService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository repository;
    private final OrganizationRepository organizationRepository;
    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public UserDto create(UserDto dto) {
        User entity = new User();
        applyDtoToEntity(dto, entity, true);
        User saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public UserDto update(Long id, UserDto dto) {
        User entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
        applyDtoToEntity(dto, entity, false);
        User saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(UserDto dto, User entity, boolean isCreate) {
        if (dto.getOrganizationId() != null) {
            entity.setOrganization(organizationRepository.findById(dto.getOrganizationId())
                .orElseThrow(() -> new EntityNotFoundException("Organization not found with id: " + dto.getOrganizationId())));
        } else if (entity.getOrganization() == null) {
            entity.setOrganization(organizationRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("No organization configured.")));
        }
        if (dto.getDepartmentId() != null) {
            entity.setDepartment(departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + dto.getDepartmentId())));
        }
        if (dto.getRoleId() != null) {
            entity.setRole(roleRepository.findById(dto.getRoleId())
                .orElseThrow(() -> new EntityNotFoundException("Role not found with id: " + dto.getRoleId())));
        } else if (dto.getRoleName() != null && !dto.getRoleName().isBlank()) {
            entity.setRole(roleRepository.findByRoleName(dto.getRoleName().trim().toUpperCase())
                .orElseThrow(() -> new EntityNotFoundException("Role not found: " + dto.getRoleName())));
        }
        if (dto.getManagerId() != null) {
            entity.setManager(repository.findById(dto.getManagerId()).orElse(null));
        }
        if (dto.getEmployeeCode() != null) entity.setEmployeeCode(dto.getEmployeeCode());
        if (dto.getFirstName() != null) entity.setFirstName(dto.getFirstName());
        if (dto.getLastName() != null) entity.setLastName(dto.getLastName());
        if (dto.getEmail() != null) entity.setEmail(dto.getEmail());
        if (dto.getPhone() != null) entity.setPhone(dto.getPhone());
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            entity.setPassword(passwordEncoder.encode(dto.getPassword()));
        } else if (isCreate && (entity.getPassword() == null || entity.getPassword().isBlank())) {
            entity.setPassword(passwordEncoder.encode("password123"));
        }
        if (dto.getDesignation() != null) entity.setDesignation(dto.getDesignation());
        if (dto.getProfileImage() != null) entity.setProfileImage(dto.getProfileImage());
        if (dto.getStatus() != null) entity.setStatus(dto.getStatus());
        if (dto.getMustChangePassword() != null) entity.setMustChangePassword(dto.getMustChangePassword());
    }

    private UserDto toDto(User entity) {
        UserDto dto = new UserDto();
        dto.setUserId(entity.getUserId());
        dto.setOrganizationId(entity.getOrganization() != null ? entity.getOrganization().getOrganizationId() : null);
        dto.setDepartmentId(entity.getDepartment() != null ? entity.getDepartment().getDepartmentId() : null);
        dto.setDepartmentName(entity.getDepartment() != null ? entity.getDepartment().getDepartmentName() : null);
        dto.setRoleId(entity.getRole() != null ? entity.getRole().getRoleId() : null);
        dto.setRoleName(entity.getRole() != null ? entity.getRole().getRoleName() : null);
        dto.setManagerId(entity.getManager() != null ? entity.getManager().getUserId() : null);
        dto.setManagerName(entity.getManager() != null
                ? (entity.getManager().getFirstName() + " " + (entity.getManager().getLastName() != null ? entity.getManager().getLastName() : "")).trim()
                : null);
        dto.setEmployeeCode(entity.getEmployeeCode());
        dto.setFirstName(entity.getFirstName());
        dto.setLastName(entity.getLastName());
        dto.setEmail(entity.getEmail());
        dto.setPhone(entity.getPhone());
        dto.setDesignation(entity.getDesignation());
        dto.setProfileImage(entity.getProfileImage());
        dto.setStatus(entity.getStatus());
        dto.setFailedAttempts(entity.getFailedAttempts());
        dto.setLockedUntil(entity.getLockedUntil());
        dto.setMustChangePassword(entity.getMustChangePassword());
        dto.setUnlockReason(entity.getUnlockReason());
        dto.setLastLogin(entity.getLastLogin());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
