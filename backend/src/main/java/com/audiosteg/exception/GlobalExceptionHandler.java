package com.audiosteg.exception;

import com.audiosteg.security.AesGcmCryptoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import javax.sound.sampled.UnsupportedAudioFileException;
import java.time.Instant;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException e) {
        log.warn("Bad request: {}", e.getMessage());
        return createResponse(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalState(IllegalStateException e) {
        log.warn("Illegal state: {}", e.getMessage());
        return createResponse(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler(AesGcmCryptoService.CryptoException.class)
    public ResponseEntity<Map<String, Object>> handleCryptoException(AesGcmCryptoService.CryptoException e) {
        log.warn("Crypto authentication error: {}", e.getMessage());
        return createResponse(HttpStatus.UNAUTHORIZED, "Decryption or authentication failed. Check password or payload integrity.");
    }

    @ExceptionHandler(UnsupportedAudioFileException.class)
    public ResponseEntity<Map<String, Object>> handleUnsupportedAudio(UnsupportedAudioFileException e) {
        log.warn("Unsupported audio format: {}", e.getMessage());
        return createResponse(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Audio format not supported. Please upload a standard 16-bit PCM WAV file.");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> handleMaxSize(MaxUploadSizeExceededException e) {
        log.warn("Max upload size exceeded: {}", e.getMessage());
        return createResponse(HttpStatus.PAYLOAD_TOO_LARGE, "Uploaded file exceeds maximum configured size limit.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGenericException(Exception e) {
        log.error("Internal server error: ", e);
        return createResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred: " + e.getMessage());
    }

    private ResponseEntity<Map<String, Object>> createResponse(HttpStatus status, String message) {
        Map<String, Object> body = Map.of(
                "status", status.value(),
                "error", status.getReasonPhrase(),
                "message", message != null ? message : "Error",
                "timestamp", Instant.now().toString()
        );
        return ResponseEntity.status(status).body(body);
    }
}
