package com.audiosteg.controller;

import com.audiosteg.dto.DecodeResponse;
import com.audiosteg.entity.EmbeddingMethod;
import com.audiosteg.service.AudioSteganographyService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/decode")
public class DecodingController {

    private final AudioSteganographyService steganographyService;

    public DecodingController(AudioSteganographyService steganographyService) {
        this.steganographyService = steganographyService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DecodeResponse> decodeStegoAudio(
            @RequestParam("stegoAudio") MultipartFile stegoAudio,
            @RequestParam("password") String password,
            @RequestParam(value = "method", defaultValue = "RL_ADAPTIVE") EmbeddingMethod method
    ) throws Exception {
        DecodeResponse response = steganographyService.decodeStegoAudio(stegoAudio, password, method);
        return ResponseEntity.ok(response);
    }
}
