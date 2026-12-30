
package com.civicpulse.repo;

import com.civicpulse.model.OtpChallenge;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpChallengeRepository extends JpaRepository<OtpChallenge, Long> {

    Optional<OtpChallenge> findByChallengeIdAndPurposeAndConsumedFalse(
            String challengeId, String purpose);

    Optional<OtpChallenge> findTopByUser_IdAndPurposeAndCreatedAtAfterOrderByCreatedAtDesc(
            Long userId, String purpose, Instant createdAfter);

    void deleteByChallengeId(String challengeId);
}
