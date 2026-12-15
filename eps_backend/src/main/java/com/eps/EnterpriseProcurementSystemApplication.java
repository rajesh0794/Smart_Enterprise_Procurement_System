package com.eps;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class EnterpriseProcurementSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(EnterpriseProcurementSystemApplication.class, args);
    }
}
