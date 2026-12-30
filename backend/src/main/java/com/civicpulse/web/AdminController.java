package com.civicpulse.web;

import static com.civicpulse.web.Dtos.*;

import com.civicpulse.model.*;
import com.civicpulse.repo.*;
import com.civicpulse.service.AuditService;
import com.civicpulse.service.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Organisations, departments, staff, users and the audit log. */
@RestController
@RequestMapping("/api/v1")
public class AdminController {
    private static final String ADMIN = "hasRole('ADMINISTRATOR')";

    record NewOrganisation(@NotBlank @Size(max = 150) String name, @NotBlank @Size(max = 20) String shortCode,
                           @NotBlank @Size(max = 100) String city) {}
    record NewDepartment(@NotNull Long orgId, @NotBlank @Size(max = 100) String name,
                         @NotEmpty List<@NotBlank String> categories) {}
    record NewStaff(@NotNull String role, @NotBlank @Size(max = 100) String name, @NotBlank @Email @Size(max = 150) String email,
                    @NotBlank @Pattern(regexp = "^\\+?[\\d\\s-]{7,15}$") String phone, @NotNull Long orgId,
                    @NotBlank String department, @NotNull @Size(min = 8, max = 72) String temporaryPassword,
                    List<String> skills, @Positive Integer maxOpenTasks) {}
    record ActiveFlag(@NotNull Boolean active) {}
    record AuditDto(String id, String orgId, String timestamp, String actor, String role, String action,
                    String entity, String entityRef, String oldValue, String newValue) {}

    private final OrganisationRepository organisations;
    private final DepartmentRepository departments;
    private final UserRepository users;
    private final AuditLogRepository auditLogs;
    private final PasswordEncoder encoder;
    private final CurrentUser current;
    private final AuditService audit;

    AdminController(OrganisationRepository organisations, DepartmentRepository departments, UserRepository users,
                    AuditLogRepository auditLogs, PasswordEncoder encoder, CurrentUser current, AuditService audit) {
        this.organisations = organisations;
        this.departments = departments;
        this.users = users;
        this.auditLogs = auditLogs;
        this.encoder = encoder;
        this.current = current;
        this.audit = audit;
    }

    /** Public: the register page needs the list. */
    @GetMapping("/organisations")
    public List<OrganisationDto> organisations() {
        return organisations.findAll().stream().map(OrganisationDto::of).toList();
    }

    @PostMapping("/organisations")
    @PreAuthorize(ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public OrganisationDto addOrganisation(@Valid @RequestBody NewOrganisation body) {
        if (organisations.existsByNameIgnoreCase(body.name().trim()) || organisations.existsByShortCodeIgnoreCase(body.shortCode().trim()))
            throw ApiException.conflict("An organisation with this name or short code already exists.");
        Organisation o = new Organisation();
        o.setName(body.name().trim());
        o.setShortCode(body.shortCode().trim().toUpperCase());
        o.setCity(body.city().trim());
        organisations.save(o);
        audit.record(current.get(), o.getId(), "ORGANISATION_CREATED", "Organisation", o.getName(), null, o.getShortCode());
        return OrganisationDto.of(o);
    }

    /** Admins see every department. Others see their own organisation's. */
    @GetMapping("/departments")
    @Transactional(readOnly = true)
    public List<DepartmentDto> departments() {
        User me = current.get();
        var list = me.getRole() == Role.ADMINISTRATOR ? departments.findAll()
                : departments.findByOrganisationId(me.getOrganisation().getId());
        return list.stream().map(this::dto).toList();
    }

    private DepartmentDto dto(Department d) {
        Long orgId = d.getOrganisation().getId();
        String lead = users.findByOrganisationIdAndRole(orgId, Role.MANAGER).stream()
                .filter(u -> u.isActive() && u.getDepartment() != null && u.getDepartment().getId().equals(d.getId()))
                .map(User::getName).findFirst().orElse("Not assigned");
        int capacity = users.findByOrganisationIdAndRole(orgId, Role.OFFICER).stream()
                .filter(u -> u.isActive() && u.getDepartment() != null && u.getDepartment().getId().equals(d.getId()))
                .mapToInt(u -> u.getMaxOpenTasks() == null ? 0 : u.getMaxOpenTasks()).sum();
        return new DepartmentDto(d.getId().toString(), orgId.toString(), d.getName(), List.of(d.getCategories().split("\\|")), lead, capacity);
    }

    @PostMapping("/departments")
    @PreAuthorize(ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public DepartmentDto addDepartment(@Valid @RequestBody NewDepartment body) {
        Organisation org = organisations.findById(body.orgId()).orElseThrow(() -> ApiException.bad("Choose an organisation."));
        if (departments.existsByOrganisationIdAndNameIgnoreCase(org.getId(), body.name().trim()))
            throw ApiException.conflict("This organisation already has a department with this name.");
        Department d = new Department();
        d.setOrganisation(org);
        d.setName(body.name().trim());
        d.setCategories(String.join("|", body.categories()));
        departments.save(d);
        audit.record(current.get(), org.getId(), "DEPARTMENT_CREATED", "Department", d.getName(), null, d.getCategories());
        return dto(d);
    }

    /** Admins see everyone, managers see their field officers, others see only themselves. */
    @GetMapping("/users")
    @Transactional(readOnly = true)
    public List<UserDto> users() {
        User me = current.get();
        List<User> list = switch (me.getRole()) {
            case ADMINISTRATOR -> users.findAll();
            case MANAGER -> {
                var mine = new java.util.ArrayList<>(users.findByOrganisationIdAndRole(me.getOrganisation().getId(), Role.OFFICER));
                mine.removeIf(u -> !u.isActive());
                mine.add(me);
                yield mine;
            }
            default -> List.of(me);
        };
        return list.stream().map(UserDto::of).toList();
    }

    @PostMapping("/users/staff")
    @PreAuthorize(ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserDto addStaff(@Valid @RequestBody NewStaff body) {
        Role role = Role.MANAGER.label.equals(body.role()) ? Role.MANAGER
                : Role.OFFICER.label.equals(body.role()) ? Role.OFFICER : null;
        if (role == null) throw ApiException.bad("Staff must be a Department Manager or a Field Officer.");
        Organisation org = organisations.findById(body.orgId()).orElseThrow(() -> ApiException.bad("Choose an organisation."));
        Department department = departments.findByOrganisationIdAndNameIgnoreCase(org.getId(), body.department())
                .orElseThrow(() -> ApiException.bad("That department is not in this organisation."));
        String email = body.email().trim().toLowerCase();
        String phone = body.phone().replaceAll("[\\s-]", "");
        String name = body.name().trim();
        if (users.existsByEmailIgnoreCase(email)) throw ApiException.conflict("A user with this email already exists.");
        if (users.existsByPhone(phone)) throw ApiException.conflict("A user with this phone number already exists.");
        if (users.existsByOrganisationIdAndNameIgnoreCaseAndRoleIn(org.getId(), name, List.of(Role.MANAGER, Role.OFFICER)))
            throw ApiException.conflict("A staff member with this name already exists. Add an initial to tell them apart.");

        User u = new User();
        u.setOrganisation(org);
        u.setDepartment(department);
        u.setName(name);
        u.setEmail(email);
        u.setPhone(phone);
        u.setPasswordHash(encoder.encode(body.temporaryPassword()));
        u.setRole(role);
        u.setMustChangePassword(true);
        if (role == Role.OFFICER) {
            if (body.skills() == null || body.skills().isEmpty() || body.maxOpenTasks() == null)
                throw ApiException.bad("Skills and maximum open tasks are required for a field officer.");
            u.setSkills(String.join("|", body.skills()));
            u.setMaxOpenTasks(body.maxOpenTasks());
        }
        users.save(u);
        audit.record(current.get(), org.getId(), "STAFF_CREATED", "User", email, null, role.label);
        return UserDto.of(u);
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize(ADMIN)
    @Transactional
    public UserDto setActive(@PathVariable Long id, @Valid @RequestBody ActiveFlag body) {
        User me = current.get();
        if (me.getId().equals(id)) throw ApiException.bad("You cannot deactivate your own account.");
        User u = users.findById(id).orElseThrow(() -> ApiException.notFound("User not found."));
        u.setActive(body.active());
        audit.record(me, u.getOrganisation().getId(), body.active() ? "USER_REACTIVATED" : "USER_DEACTIVATED",
                "User", u.getEmail(), null, null);
        return UserDto.of(u);
    }

    @GetMapping("/audit-logs")
    @PreAuthorize(ADMIN)
    public List<AuditDto> auditLogs() {
        return auditLogs.findTop500ByOrderByCreatedAtDescIdDesc().stream()
                .map(a -> new AuditDto(a.getId().toString(), a.getOrganisationId().toString(), a.getCreatedAt().toString(),
                        a.getActor(), a.getActorRole(), a.getAction(), a.getEntity(), a.getEntityRef(), a.getOldValue(), a.getNewValue()))
                .toList();
    }
}
