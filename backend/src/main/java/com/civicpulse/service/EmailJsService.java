
package com.civicpulse.service;

import com.civicpulse.model.User;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class EmailJsService {

    private final RestClient restClient = RestClient.create();

    @Value("${emailjs.api-url}")
    private String apiUrl;

    @Value("${emailjs.service-id}")
    private String serviceId;

    @Value("${emailjs.template-id}")
    private String templateId;

    @Value("${emailjs.public-key}")
    private String publicKey;

    @Value("${emailjs.private-key}")
    private String privateKey;

    public void sendOtp(User user, String otp, String purpose) {

        Map<String, Object> payload = Map.of(
                "service_id", serviceId,
                "template_id", templateId,
                "user_id", publicKey,
                "accessToken", privateKey,
                "template_params", Map.of(
                        "to_email", user.getEmail(),
                        "to_name", user.getName(),
                        "purpose", purpose,
                        "otp", otp
                )
        );

        try {
            restClient.post()
                    .uri(apiUrl)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();

        } catch (RestClientException ex) {
            throw new IllegalStateException(
                    "Unable to send verification email. Please try again later."
            );
        }
    }
}
