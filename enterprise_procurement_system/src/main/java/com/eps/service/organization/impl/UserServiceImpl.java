package com.eps.service.organization.impl;

import com.eps.dto.organization.UserDto;
import com.eps.entity.organization.User;
import com.eps.service.organization.UserService;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.RoleRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import com.eps.repository.organization.OrganizationRepository;
import com.eps.repository.organization.UserRepository;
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

    @Override
    public UserDto create(UserDto dto) {
        User entity = new User();
        applyDtoToEntity(dto, entity);
        User saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public UserDto update(Long id, UserDto dto) {
        User entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
        applyDtoToEntity(dto, entity);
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

    private void applyDtoToEntity(UserDto dto, User entity) {
        entity.setUserId(dto.getUserId());
        if (dto.getOrganizationId() != null) {
            entity.setOrganization(organizationRepository.findById(dto.getOrganizationId())
                .orElseThrow(() -> new EntityNotFoundException("Organization not found with id: " + dto.getOrganizationId())));
        }
        if (dto.getDepartmentId() != null) {
            entity.setDepartment(departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + dto.getDepartmentId())));
        }
        if (dto.getRoleId() != null) {
            entity.setRole(roleRepository.findById(dto.getRoleId())
                .orElseThrow(() -> new EntityNotFoundException("Role not found with id: " + dto.getRoleId())));
        }
        entity.setEmployeeCode(dto.getEmployeeCode());
        entity.setFirstName(dto.getFirstName());
        entity.setLastName(dto.getLastName());
        entity.setEmail(dto.getEmail());
        entity.setPhone(dto.getPhone());
        entity.setPassword(dto.getPassword());
        entity.setDesignation(dto.getDesignation());
        entity.setProfileImage(dto.getProfileImage());
        entity.setStatus(dto.getStatus());
        entity.setLastLogin(dto.getLastLogin());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private UserDto toDto(User entity) {
        UserDto dto = new UserDto();
        dto.setUserId(entity.getUserId());
        dto.setOrganizationId(entity.getOrganization() != null ? entity.getOrganization().getOrganizationId() : null);
        dto.setDepartmentId(entity.getDepartment() != null ? entity.getDepartment().getDepartmentId() : null);
        dto.setRoleId(entity.getRole() != null ? entity.getRole().getRoleId() : null);
        dto.setEmployeeCode(entity.getEmployeeCode());
        dto.setFirstName(entity.getFirstName());
        dto.setLastName(entity.getLastName());
        dto.setEmail(entity.getEmail());
        dto.setPhone(entity.getPhone());
        dto.setPassword(entity.getPassword());
        dto.setDesignation(entity.getDesignation());
        dto.setProfileImage(entity.getProfileImage());
        dto.setStatus(entity.getStatus());
        dto.setLastLogin(entity.getLastLogin());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
