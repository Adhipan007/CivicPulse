
package com.civicpulse.service;

import com.civicpulse.model.OtpChallenge;
import com.civicpulse.model.User;
import com.civicpulse.repo.OtpChallengeRepository;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OtpService {

    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int MAX_ATTEMPTS = 5;

    private final OtpChallengeRepository challenges;
    private final PasswordEncoder encoder;
    private final EmailJsService emailService;
    private final SecureRandom random = new SecureRandom();

    public OtpService(
            OtpChallengeRepository challenges,
            PasswordEncoder encoder,
            EmailJsService emailService) {
        this.challenges = challenges;
        this.encoder = encoder;
        this.emailService = emailService;
    }

    @Transactional
    public String sendOtp(User user, String purpose) {

        Instant now = Instant.now();

        var recentChallenge = challenges
        .findTopByUser_IdAndPurposeAndCreatedAtAfterOrderByCreatedAtDesc(
                user.getId(), purpose,
                now.minusSeconds(RESEND_COOLDOWN_SECONDS));

if (recentChallenge.isPresent()) {
    return recentChallenge.get().getChallengeId();
}

        String otp = String.format("%06d", random.nextInt(1_000_000));
        String challengeId = UUID.randomUUID().toString();

        OtpChallenge challenge = new OtpChallenge();
        challenge.setChallengeId(challengeId);
        challenge.setUser(user);
        challenge.setPurpose(purpose);
        challenge.setOtpHash(encoder.encode(otp));
        challenge.setCreatedAt(now);
        challenge.setExpiresAt(now.plusSeconds(OTP_EXPIRY_MINUTES * 60L));
        challenge.setAttempts(0);
        challenge.setConsumed(false);

        challenges.save(challenge);

        emailService.sendOtp(user, otp,
                purpose.equals("LOGIN") ? "Login verification" : "Password reset");

        return challengeId;
    }

   
    
@Transactional
public User verifyOtp(String challengeId, String purpose, String otp) {

    OtpChallenge challenge = challenges
            .findByChallengeIdAndPurposeAndConsumedFalse(challengeId, purpose)
            .orElse(null);

    if (challenge == null) {
        return null;
    }

    if (challenge.getExpiresAt().isBefore(Instant.now())
            || challenge.getAttempts() >= MAX_ATTEMPTS) {
        challenge.setConsumed(true);
        challenges.save(challenge);
        return null;
    }

    challenge.setAttempts(challenge.getAttempts() + 1);

    if (!encoder.matches(otp, challenge.getOtpHash())) {
        if (challenge.getAttempts() >= MAX_ATTEMPTS) {
            challenge.setConsumed(true);
        }
        challenges.save(challenge);
        return null;
    }

    challenge.setConsumed(true);
    challenges.save(challenge);

    return challenge.getUser();
}

}
