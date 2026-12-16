package com.eps.controller.common;

import com.eps.entity.common.StorageErrorLog;
import com.eps.repository.common.StorageErrorLogRepository;
import com.eps.service.common.NeonS3StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/storage")
@RequiredArgsConstructor
public class StorageController {

    private final NeonS3StorageService storageService;
    private final StorageErrorLogRepository storageErrorLogRepository;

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
        String key = body.getOrDefault("key", "uploads/file.pdf");
        String contentType = body.getOrDefault("contentType", "application/pdf");
        byte[] bytes;
        if (body.containsKey("base64") && body.get("base64") != null && !body.get("base64").isBlank()) {
            bytes = Base64.getDecoder().decode(body.get("base64"));
        } else {
            bytes = body.getOrDefault("content", "").getBytes(StandardCharsets.UTF_8);
        }
        if (!storageService.isConfigured()) {
            return ResponseEntity.ok(Map.of(
                    "bucket", storageService.getBucket(),
                    "key", key,
                    "status", "LOCAL_METADATA_SAVED",
                    "viewUrl", ""
            ));
        }
        try {
            return ResponseEntity.ok(storageService.uploadTextOrBytes(key, bytes, contentType));
        } catch (RuntimeException ex) {
            storageErrorLogRepository.save(StorageErrorLog.builder()
                    .operation("UPLOAD")
                    .objectKey(key)
                    .errorMessage(ex.getMessage() != null && ex.getMessage().length() > 480 ? ex.getMessage().substring(0, 480) : ex.getMessage())
                    .build());
            throw ex;
        }
    }

    @PostMapping("/presign-get")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> presignGet(@RequestBody Map<String, Object> body) {
        String key = String.valueOf(body.getOrDefault("key", "uploads/file.pdf"));
        int expires = body.get("expiresInSeconds") == null
                ? 3600
                : Integer.parseInt(String.valueOf(body.get("expiresInSeconds")));
        if (!storageService.isConfigured()) {
            return Map.of("key", key, "expiresInSeconds", expires, "viewUrl", "");
        }
        return Map.of(
                "key", key,
                "expiresInSeconds", expires,
                "viewUrl", storageService.presignGetUrl(key, expires)
        );
    }
}
