package com.audiosteg.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

public class AesGcmCryptoServiceTest {

    private AesGcmCryptoService cryptoService;

    @BeforeEach
    void setUp() {
        cryptoService = new AesGcmCryptoService();
    }

    @Test
    void testEncryptDecryptTextRoundTrip() {
        String original = "Confidential Top Secret Mission Payload 2026!";
        String password = "StrongPassword@123!";

        byte[] encrypted = cryptoService.encrypt(original.getBytes(StandardCharsets.UTF_8), password);
        assertNotNull(encrypted);
        assertFalse(Arrays.equals(original.getBytes(StandardCharsets.UTF_8), encrypted));

        byte[] decrypted = cryptoService.decrypt(encrypted, password);
        assertEquals(original, new String(decrypted, StandardCharsets.UTF_8));
    }

    @Test
    void testEncryptDecryptBinaryDataRoundTrip() {
        byte[] randomBytes = new byte[1024];
        new Random(42).nextBytes(randomBytes);
        String password = "SecureKey#99";

        byte[] encrypted = cryptoService.encrypt(randomBytes, password);
        byte[] decrypted = cryptoService.decrypt(encrypted, password);

        assertArrayEquals(randomBytes, decrypted);
    }

    @Test
    void testWrongPasswordFailsAuthentication() {
        byte[] data = "Classified Information".getBytes(StandardCharsets.UTF_8);
        byte[] encrypted = cryptoService.encrypt(data, "CorrectPassword123");

        assertThrows(AesGcmCryptoService.CryptoException.class, () -> {
            cryptoService.decrypt(encrypted, "WrongPassword456");
        });
    }

    @Test
    void testTamperedCiphertextFailsIntegrityCheck() {
        byte[] data = "Integrity critical message".getBytes(StandardCharsets.UTF_8);
        byte[] encrypted = cryptoService.encrypt(data, "Password123");

        // Tamper with the last byte (auth tag)
        encrypted[encrypted.length - 1] ^= 0x01;

        assertThrows(AesGcmCryptoService.CryptoException.class, () -> {
            cryptoService.decrypt(encrypted, "Password123");
        });
    }
}
