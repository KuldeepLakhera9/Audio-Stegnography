package com.audiosteg.dto;

import com.audiosteg.entity.SecretType;

public record DecodeResponse(
        boolean success,
        SecretType secretType,
        String textPayload,
        String imageBase64,
        String mimeType,
        String sha256Checksum,
        boolean verified,
        String message
) {}
