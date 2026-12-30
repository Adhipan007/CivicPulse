
package com.civicpulse.web;

import static com.civicpulse.web.Dtos.UserDto;

import com.civicpulse.model.*;
import com.civicpulse.repo.*;
import com.civicpulse.security.JwtService;
import com.civicpulse.service.CurrentUser;
import com.civicpulse.service.OtpService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    record Login(@NotBlank @Email String email, @NotBlank String password) {}

    record Register(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotNull @Size(min = 8, max = 72) String password,
            @NotNull Long orgId) {}

    record ChangePassword(
            @NotBlank String currentPassword,
            @NotNull @Size(min = 8, max = 72) String newPassword) {}

    record VerifyOtp(
            @NotBlank String challengeId,
            @NotBlank @Pattern(regexp = "\\d{6}") String otp) {}

    record ForgotPassword(@NotBlank @Email String email) {}

    record ResetPassword(
            @NotBlank String challengeId,
            @NotBlank @Pattern(regexp = "\\d{6}") String otp,
            @NotNull @Size(min = 8, max = 72) String newPassword) {}

    record Session(String token, UserDto user) {}
    record ChallengeResponse(String message, String challengeId) {}
    record MessageResponse(String message) {}

    private final UserRepository users;
    private final OrganisationRepository organisations;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final CurrentUser current;
    private final OtpService otpService;

    AuthController(
            UserRepository users,
            OrganisationRepository organisations,
            PasswordEncoder encoder,
            JwtService jwt,
            CurrentUser current,
            OtpService otpService) {
        this.users = users;
        this.organisations = organisations;
        this.encoder = encoder;
        this.jwt = jwt;
        this.current = current;
        this.otpService = otpService;
    }

    @PostMapping("/login")
    public ChallengeResponse login(@Valid @RequestBody Login body) {

        User user = users.findByEmailIgnoreCase(body.email().trim())
                .filter(u -> u.isActive()
                        && encoder.matches(body.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        String challengeId = otpService.sendOtp(user, "LOGIN");

        return new ChallengeResponse(
                "Verification code sent to your registered email.",
                challengeId);
    }

    @PostMapping("/login/verify")
    public Session verifyLogin(@Valid @RequestBody VerifyOtp body) {

        User user = otpService.verifyOtp(
                body.challengeId(), "LOGIN", body.otp());

        if (user == null || !user.isActive()) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED, "Invalid or expired OTP.");
        }

        return session(user);
    }

    @PostMapping("/forgot-password")
public ChallengeResponse forgotPassword(
        @Valid @RequestBody ForgotPassword body) {

    String challengeId = java.util.UUID.randomUUID().toString();

    var user = users.findByEmailIgnoreCase(body.email().trim())
            .filter(User::isActive);

    if (user.isPresent()) {
        try {
            challengeId = otpService.sendOtp(
                    user.get(), "FORGOT_PASSWORD");
        } catch (IllegalStateException ignored) {
            // Keep the response generic.
        }
    }

    return new ChallengeResponse(
            "If an account exists for that email, a verification code will be sent.",
            challengeId);
}

    @PostMapping("/forgot-password/reset")
    public MessageResponse resetPassword(
            @Valid @RequestBody ResetPassword body) {

        User user = otpService.verifyOtp(
                body.challengeId(), "FORGOT_PASSWORD", body.otp());

        if (user == null || !user.isActive()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "Invalid or expired OTP.");
        }

        user.setPasswordHash(encoder.encode(body.newPassword()));
        user.setMustChangePassword(false);
        users.save(user);

        return new MessageResponse("Password reset successfully.");
    }

    /** Public registration always creates a Resident. */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Session register(@Valid @RequestBody Register body) {

        String email = body.email().trim().toLowerCase();

        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict(
                    "An account with this email already exists.");
        }

        User user = new User();
        user.setOrganisation(
                organisations.findById(body.orgId())
                        .orElseThrow(() -> ApiException.bad(
                                "Choose an organisation.")));

        user.setName(body.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(body.password()));
        user.setRole(Role.RESIDENT);

        return session(users.save(user));
    }

    @GetMapping("/me")
    public UserDto me() {
        return UserDto.of(current.get());
    }

    @PostMapping("/change-password")
    public UserDto changePassword(
            @Valid @RequestBody ChangePassword body) {

        User user = current.get();

        if (!encoder.matches(
                body.currentPassword(), user.getPasswordHash())) {
            throw ApiException.bad("Current password is wrong.");
        }

        if (body.currentPassword().equals(body.newPassword())) {
            throw ApiException.bad("Choose a different new password.");
        }

        user.setPasswordHash(encoder.encode(body.newPassword()));
        user.setMustChangePassword(false);

        return UserDto.of(users.save(user));
    }

    private Session session(User user) {
        return new Session(jwt.create(user.getId()), UserDto.of(user));
    }
}
