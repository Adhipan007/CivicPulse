CREATE TABLE otp_challenges (
    id BIGINT NOT NULL AUTO_INCREMENT,
    challenge_id VARCHAR(36) NOT NULL,
    user_id BIGINT NOT NULL,
    purpose VARCHAR(30) NOT NULL,
    otp_hash VARCHAR(100) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    consumed BOOLEAN NOT NULL DEFAULT FALSE,

    PRIMARY KEY (id),
    UNIQUE KEY uk_otp_challenge_id (challenge_id),
    KEY idx_otp_user_purpose (user_id, purpose),

    CONSTRAINT fk_otp_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);