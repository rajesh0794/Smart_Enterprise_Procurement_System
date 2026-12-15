package com.eps.security;

import com.eps.entity.organization.User;
import com.eps.entity.supplier.Supplier;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.supplier.SupplierRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Component
@Profile({"demo", "dev"})
@RequiredArgsConstructor
public class PasswordMigrationRunner implements CommandLineRunner {

    private final UserRepository userRepository;
    private final SupplierRepository supplierRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        List<User> users = userRepository.findAll();
        int migratedUsers = 0;
        for (User user : users) {
            String pwd = user.getPassword();
            if (pwd != null && !pwd.isBlank() && !isBcrypt(pwd)) {
                user.setPassword(passwordEncoder.encode(pwd));
                userRepository.save(user);
                migratedUsers++;
            }
        }

        List<Supplier> suppliers = supplierRepository.findAll();
        int migratedSuppliers = 0;
        for (Supplier supplier : suppliers) {
            String pwd = supplier.getPassword();
            if (pwd != null && !pwd.isBlank() && !isBcrypt(pwd)) {
                supplier.setPassword(passwordEncoder.encode(pwd));
                supplierRepository.save(supplier);
                migratedSuppliers++;
            }
        }

        if (migratedUsers > 0 || migratedSuppliers > 0) {
            log.info("BCrypt password migration completed: {} users, {} suppliers", migratedUsers, migratedSuppliers);
        }
    }

    private boolean isBcrypt(String value) {
        return value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$");
    }
}
