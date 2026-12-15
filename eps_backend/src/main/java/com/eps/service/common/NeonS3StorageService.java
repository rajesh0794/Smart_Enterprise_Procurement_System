package com.eps.service.common;

import com.eps.exception.BusinessRuleException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;

/**
 * Zero-dependency AWS Signature V4 client & presigned URL generator for
 * S3-compatible Neon Storage (path-style URLs).
 */
@Slf4j
@Service
public class NeonS3StorageService {

    private static final DateTimeFormatter AMZ_DATE = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
    private static final DateTimeFormatter DATE_STAMP = DateTimeFormatter.ofPattern("yyyyMMdd");

    @Value("${eps.storage.endpoint:}")
    private String endpoint;

    @Value("${eps.storage.access-key:}")
    private String accessKey;

    @Value("${eps.storage.secret-key:}")
    private String secretKey;

    @Value("${eps.storage.region:ap-southeast-1}")
    private String region;

    @Value("${eps.storage.bucket:assets}")
    private String bucket;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public boolean isConfigured() {
        return endpoint != null && !endpoint.isBlank()
                && accessKey != null && !accessKey.isBlank()
                && secretKey != null && !secretKey.isBlank();
    }

    public Map<String, Object> uploadTextOrBytes(String key, byte[] body, String contentType) {
        ensureConfigured();
        String cleanKey = normalizeKey(key);
        try {
            URI baseUri = URI.create(endpoint.endsWith("/") ? endpoint.substring(0, endpoint.length() - 1) : endpoint);
            String host = baseUri.getHost() + (baseUri.getPort() > 0 ? ":" + baseUri.getPort() : "");
            String canonicalUri = "/" + bucket + "/" + encodePathSegments(cleanKey);

            HttpResponse<String> res = sendSignedPut(baseUri, host, canonicalUri, body, contentType);
            if (res.statusCode() == 404 && res.body() != null && res.body().contains("NoSuchBucket")) {
                sendSignedPut(baseUri, host, "/" + bucket, new byte[0], "application/xml");
                res = sendSignedPut(baseUri, host, canonicalUri, body, contentType);
            }
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                throw new BusinessRuleException("Neon S3 upload failed (" + res.statusCode() + "): " + res.body());
            }

            String viewUrl = presignGetUrl(cleanKey, 3600);
            return Map.of(
                    "bucket", bucket,
                    "key", cleanKey,
                    "status", "UPLOADED",
                    "httpStatus", res.statusCode(),
                    "viewUrl", viewUrl
            );
        } catch (BusinessRuleException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessRuleException("Failed to upload object to Neon S3 storage: " + e.getMessage());
        }
    }

    private HttpResponse<String> sendSignedPut(URI baseUri, String host, String canonicalUri, byte[] body, String contentType) throws Exception {
        ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
        String amzDate = now.format(AMZ_DATE);
        String dateStamp = now.format(DATE_STAMP);
        String payloadHash = sha256Hex(body);

        String canonicalHeaders = "host:" + host + "\n"
                + "x-amz-content-sha256:" + payloadHash + "\n"
                + "x-amz-date:" + amzDate + "\n";
        String signedHeaders = "host;x-amz-content-sha256;x-amz-date";

        String canonicalRequest = "PUT\n"
                + canonicalUri + "\n"
                + "\n"
                + canonicalHeaders + "\n"
                + signedHeaders + "\n"
                + payloadHash;

        String scope = dateStamp + "/" + region + "/s3/aws4_request";
        String stringToSign = "AWS4-HMAC-SHA256\n"
                + amzDate + "\n"
                + scope + "\n"
                + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));

        byte[] signingKey = deriveSigningKey(secretKey, dateStamp, region, "s3");
        String signature = HexFormat.of().formatHex(hmacSha256(signingKey, stringToSign));

        String authorization = "AWS4-HMAC-SHA256 Credential=" + accessKey + "/" + scope
                + ", SignedHeaders=" + signedHeaders
                + ", Signature=" + signature;

        URI targetUri = URI.create(baseUri + canonicalUri);
        HttpRequest req = HttpRequest.newBuilder(targetUri)
                .timeout(Duration.ofSeconds(20))
                .header("x-amz-date", amzDate)
                .header("x-amz-content-sha256", payloadHash)
                .header("Content-Type", contentType != null ? contentType : "application/octet-stream")
                .header("Authorization", authorization)
                .PUT(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();

        return httpClient.send(req, HttpResponse.BodyHandlers.ofString());
    }

    public String presignGetUrl(String key, int expiresInSeconds) {
        ensureConfigured();
        String cleanKey = normalizeKey(key);
        int ttl = Math.max(60, Math.min(604800, expiresInSeconds));
        try {
            URI baseUri = URI.create(endpoint.endsWith("/") ? endpoint.substring(0, endpoint.length() - 1) : endpoint);
            String host = baseUri.getHost() + (baseUri.getPort() > 0 ? ":" + baseUri.getPort() : "");
            String canonicalUri = "/" + bucket + "/" + encodePathSegments(cleanKey);

            ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
            String amzDate = now.format(AMZ_DATE);
            String dateStamp = now.format(DATE_STAMP);
            String scope = dateStamp + "/" + region + "/s3/aws4_request";

            Map<String, String> query = new TreeMap<>();
            query.put("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
            query.put("X-Amz-Credential", accessKey + "/" + scope);
            query.put("X-Amz-Date", amzDate);
            query.put("X-Amz-Expires", String.valueOf(ttl));
            query.put("X-Amz-SignedHeaders", "host");

            StringBuilder qs = new StringBuilder();
            for (var entry : query.entrySet()) {
                if (!qs.isEmpty()) qs.append('&');
                qs.append(urlEncode(entry.getKey())).append('=').append(urlEncode(entry.getValue()));
            }

            String canonicalRequest = "GET\n"
                    + canonicalUri + "\n"
                    + qs + "\n"
                    + "host:" + host + "\n\n"
                    + "host\n"
                    + "UNSIGNED-PAYLOAD";

            String stringToSign = "AWS4-HMAC-SHA256\n"
                    + amzDate + "\n"
                    + scope + "\n"
                    + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));

            byte[] signingKey = deriveSigningKey(secretKey, dateStamp, region, "s3");
            String signature = HexFormat.of().formatHex(hmacSha256(signingKey, stringToSign));

            return baseUri + canonicalUri + "?" + qs + "&X-Amz-Signature=" + signature;
        } catch (Exception e) {
            throw new BusinessRuleException("Failed to sign Neon S3 URL: " + e.getMessage());
        }
    }

    public String getBucket() {
        return bucket;
    }

    public String getRegion() {
        return region;
    }

    public String getEndpoint() {
        return endpoint;
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new BusinessRuleException("Neon S3 credentials are not configured in environment (.env).");
        }
    }

    private String normalizeKey(String key) {
        if (key == null || key.isBlank()) {
            return "uploads/file.txt";
        }
        return key.startsWith("/") ? key.substring(1) : key;
    }

    private String encodePathSegments(String path) {
        String[] parts = path.split("/");
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            if (i > 0) out.append('/');
            out.append(urlEncode(parts[i]));
        }
        return out.toString();
    }

    private String urlEncode(String val) {
        return URLEncoder.encode(val, StandardCharsets.UTF_8).replace("+", "%20").replace("%7E", "~");
    }

    private byte[] deriveSigningKey(String key, String dateStamp, String regionName, String serviceName) throws Exception {
        byte[] kSecret = ("AWS4" + key).getBytes(StandardCharsets.UTF_8);
        byte[] kDate = hmacSha256(kSecret, dateStamp);
        byte[] kRegion = hmacSha256(kDate, regionName);
        byte[] kService = hmacSha256(kRegion, serviceName);
        return hmacSha256(kService, "aws4_request");
    }

    private byte[] hmacSha256(byte[] key, String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }

    private String sha256Hex(byte[] input) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(input);
        return HexFormat.of().formatHex(digest);
    }
}
