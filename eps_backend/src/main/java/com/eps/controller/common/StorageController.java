package com.eps.controller.common;

import com.eps.service.common.NeonS3StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/storage")
@RequiredArgsConstructor
public class StorageController {

    private final NeonS3StorageService storageService;

    @GetMapping("/status")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> status() {
        return Map.of(
                "configured", storageService.isConfigured(),
                "bucket", storageService.getBucket(),
                "region", storageService.getRegion(),
                "endpoint", storageService.getEndpoint() != null ? storageService.getEndpoint() : ""
        );
    }

    @PostMapping("/upload")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> upload(@RequestBody Map<String, String> body) {
        String key = body.getOrDefault("key", "uploads/file.txt");
        String content = body.getOrDefault("content", "");
        String contentType = body.getOrDefault("contentType", "text/plain");
        return ResponseEntity.ok(storageService.uploadTextOrBytes(key, content.getBytes(StandardCharsets.UTF_8), contentType));
    }

    @PostMapping("/presign-get")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> presignGet(@RequestBody Map<String, Object> body) {
        String key = String.valueOf(body.getOrDefault("key", "uploads/file.txt"));
        int expires = body.get("expiresInSeconds") == null
                ? 3600
                : Integer.parseInt(String.valueOf(body.get("expiresInSeconds")));
        return Map.of(
                "key", key,
                "expiresInSeconds", expires,
                "viewUrl", storageService.presignGetUrl(key, expires)
        );
    }
}
