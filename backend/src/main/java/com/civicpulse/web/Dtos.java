package com.civicpulse.web;

import com.civicpulse.model.*;
import java.util.Arrays;
import java.util.List;

/** JSON shapes sent to the frontend. IDs are strings. Password hashes are never included. */
public final class Dtos {
    private Dtos() {}

    public record OrganisationDto(String id, String name, String shortCode, String city) {
        public static OrganisationDto of(Organisation o) {
            return new OrganisationDto(o.getId().toString(), o.getName(), o.getShortCode(), o.getCity());
        }
    }

    public record DepartmentDto(String id, String orgId, String name, List<String> categories, String lead, int capacity) {}

    public record UserDto(String id, String orgId, String name, String initials, String email, String phone, String role,
                          String department, boolean active, boolean mustChangePassword, List<String> skills, Integer maxOpenTasks) {
        public static UserDto of(User u) {
            String initials = Arrays.stream(u.getName().trim().split("\\s+")).limit(2)
                    .map(p -> p.substring(0, 1).toUpperCase()).reduce("", String::concat);
            return new UserDto(u.getId().toString(), u.getOrganisation().getId().toString(), u.getName(), initials,
                    u.getEmail(), u.getPhone() == null ? "" : u.getPhone(), u.getRole().label,
                    u.getDepartment() == null ? "" : u.getDepartment().getName(), u.isActive(), u.isMustChangePassword(),
                    u.getSkills() == null ? List.of() : List.of(u.getSkills().split("\\|")), u.getMaxOpenTasks());
        }
    }
}
