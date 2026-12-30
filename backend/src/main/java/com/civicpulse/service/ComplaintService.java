package com.civicpulse.service;

import com.civicpulse.model.*;
import com.civicpulse.repo.*;
import com.civicpulse.web.ApiException;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** All issue rules live here: who may see, move and assign each issue. */
@Service
@Transactional
public class ComplaintService {
    private static final List<Status> OPEN_TASKS = List.of(Status.ASSIGNED, Status.IN_PROGRESS, Status.REOPENED);

    public record NewIssue(String title, String description, String category, String severity, String affectedArea,
                           String ward, String address, Double lat, Double lng) {}
    public record HistoryDto(String status, String actor, String note, String at) {}
    public record CommentDto(String id, String author, String role, String text, String createdAt) {}
    public record ComplaintDto(String id, String orgId, String reference, String title, String description, String category,
                               String severity, String affectedArea, String ward, String department, String status,
                               String assignedTo, String reportedBy, String address, Double lat, Double lng,
                               String createdAt, String slaDeadline, Long version,
                               List<HistoryDto> history, List<CommentDto> comments,
                               List<Object> attachments, List<Object> duplicateCandidates) {}

    private final ComplaintRepository complaints;
    private final DepartmentRepository departments;
    private final HistoryEntryRepository history;
    private final CommentRepository comments;
    private final UserRepository users;
    private final AuditService audit;

    ComplaintService(ComplaintRepository complaints, DepartmentRepository departments, HistoryEntryRepository history,
                     CommentRepository comments, UserRepository users, AuditService audit) {
        this.complaints = complaints;
        this.departments = departments;
        this.history = history;
        this.comments = comments;
        this.users = users;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> list(User me) {
        List<Complaint> found = switch (me.getRole()) {
            case ADMINISTRATOR -> complaints.findAll();
            case MANAGER -> complaints.findByOrganisationId(me.getOrganisation().getId());
            case OFFICER -> complaints.findByAssigneeId(me.getId());
            case RESIDENT -> complaints.findByReporterId(me.getId());
        };
        return toDtos(me, found);
    }

    public ComplaintDto create(User me, NewIssue in) {
        if (me.getRole() != Role.RESIDENT) throw ApiException.forbidden("Only residents can report issues.");
        Complaint c = new Complaint();
        c.setOrganisation(me.getOrganisation());
        c.setReporter(me);
        c.setTitle(in.title().trim());
        c.setDescription(in.description().trim());
        c.setCategory(in.category());
        c.setSeverity(in.severity());
        c.setAffectedArea(in.affectedArea());
        c.setWard(in.ward());
        c.setAddress(in.address());
        c.setLat(in.lat());
        c.setLng(in.lng());
        c.setDepartment(departments.findByOrganisationId(me.getOrganisation().getId()).stream()
                .filter(d -> Arrays.asList(d.getCategories().split("\\|")).contains(in.category()))
                .findFirst().orElse(null));
        c.setStatus(Status.SUBMITTED);
        c.setCreatedAt(Instant.now());
        int hours = switch (in.severity()) { case "Critical" -> 8; case "High" -> 24; default -> 36; };
        c.setSlaDeadline(c.getCreatedAt().plus(Duration.ofHours(hours)));
        complaints.saveAndFlush(c);
        addHistory(c, me, "Issue reported");
        audit.record(me, c.getOrganisation().getId(), "COMPLAINT_CREATED", "Complaint", c.reference(), null, "Submitted");
        return one(me, c);
    }

    public ComplaintDto transition(User me, Long id, Status to, String note, Long version) {
        Complaint c = visible(me, id);
        checkVersion(c, version);
        Status from = c.getStatus();
        boolean manager = me.getRole() == Role.MANAGER;
        boolean ownTask = me.getRole() == Role.OFFICER && c.getAssignee() != null && c.getAssignee().getId().equals(me.getId());

        boolean allowed = switch (to) {
            case TRIAGED -> manager && from == Status.SUBMITTED;
            case IN_PROGRESS -> ownTask && (from == Status.ASSIGNED || from == Status.REOPENED);
            case RESOLVED -> ownTask && from == Status.IN_PROGRESS;
            case VERIFIED, REOPENED -> manager && from == Status.RESOLVED;
            default -> false; // Assigned happens only through assignment
        };
        if (!allowed) throw ApiException.forbidden("You cannot move this issue from " + from.label + " to " + to.label + ".");

        String text = note == null ? "" : note.trim();
        if (to == Status.REOPENED && text.replaceFirst("^Reopened:\\s*", "").isEmpty())
            throw ApiException.bad("A reason is required to reopen an issue.");

        c.setStatus(to);
        complaints.saveAndFlush(c);
        addHistory(c, me, text.isEmpty() ? "Moved to " + to.label : text);
        audit.record(me, c.getOrganisation().getId(), "STATUS_TRANSITION", "Complaint", c.reference(), from.label, to.label);
        return one(me, c);
    }

    public ComplaintDto assign(User me, Long id, Long officerId, String reason, Long version) {
        if (me.getRole() != Role.MANAGER) throw ApiException.forbidden("Only managers can assign issues.");
        Complaint c = visible(me, id);
        checkVersion(c, version);
        if (!List.of(Status.TRIAGED, Status.ASSIGNED, Status.IN_PROGRESS, Status.REOPENED).contains(c.getStatus()))
            throw ApiException.bad("Triage the issue before assigning it.");
        User officer = users.findById(officerId)
                .filter(u -> u.isActive() && u.getRole() == Role.OFFICER
                        && u.getOrganisation().getId().equals(c.getOrganisation().getId()))
                .orElseThrow(() -> ApiException.bad("Choose an active field officer from this organisation."));
        User previous = c.getAssignee();
        if (previous != null && previous.getId().equals(officer.getId())) throw ApiException.bad("Already assigned to this officer.");
        String why = reason == null ? "" : reason.trim();
        if (previous != null && why.isEmpty()) throw ApiException.bad("A reason is required to reassign.");
        if (officer.getMaxOpenTasks() != null
                && complaints.countByAssigneeIdAndStatusIn(officer.getId(), OPEN_TASKS) >= officer.getMaxOpenTasks())
            throw ApiException.conflict(officer.getName() + " already has the maximum number of open tasks.");

        c.setAssignee(officer);
        if (officer.getDepartment() != null && c.getDepartment() == null) c.setDepartment(officer.getDepartment());
        if (c.getStatus() == Status.TRIAGED || c.getStatus() == Status.REOPENED) c.setStatus(Status.ASSIGNED);
        complaints.saveAndFlush(c);
        addHistory(c, me, previous == null ? "Assigned to " + officer.getName() : "Reassigned to " + officer.getName() + ": " + why);
        audit.record(me, c.getOrganisation().getId(), "ASSIGNMENT_CREATED", "Assignment", c.reference(),
                previous == null ? "Unassigned" : previous.getName(), officer.getName());
        return one(me, c);
    }

    public ComplaintDto comment(User me, Long id, String text) {
        if (me.getRole() == Role.RESIDENT) throw ApiException.forbidden("Internal notes are for staff only.");
        Complaint c = visible(me, id);
        Comment comment = new Comment();
        comment.setComplaintId(c.getId());
        comment.setAuthor(me);
        comment.setBody(text.trim());
        comment.setCreatedAt(Instant.now());
        comments.save(comment);
        return one(me, c);
    }

    private Complaint visible(User me, Long id) {
        Complaint c = complaints.findById(id).orElseThrow(() -> ApiException.notFound("Issue not found."));
        boolean ok = switch (me.getRole()) {
            case ADMINISTRATOR -> true;
            case MANAGER -> c.getOrganisation().getId().equals(me.getOrganisation().getId());
            case OFFICER -> c.getAssignee() != null && c.getAssignee().getId().equals(me.getId());
            case RESIDENT -> c.getReporter().getId().equals(me.getId());
        };
        // "Not found" rather than "forbidden", so IDs cannot be probed.
        if (!ok) throw ApiException.notFound("Issue not found.");
        return c;
    }

    private void checkVersion(Complaint c, Long version) {
        if (version != null && !version.equals(c.getVersion()))
            throw ApiException.conflict("Someone else changed this issue. Refresh and try again.");
    }

    private void addHistory(Complaint c, User actor, String note) {
        HistoryEntry h = new HistoryEntry();
        h.setComplaintId(c.getId());
        h.setStatus(c.getStatus());
        h.setActor(actor.getName());
        h.setNote(note.length() > 600 ? note.substring(0, 600) : note);
        h.setCreatedAt(Instant.now());
        history.save(h);
    }

    private ComplaintDto one(User me, Complaint c) {
        return toDtos(me, List.of(c)).get(0);
    }

    private List<ComplaintDto> toDtos(User me, List<Complaint> list) {
        List<Long> ids = list.stream().map(Complaint::getId).toList();
        boolean staff = me.getRole() != Role.RESIDENT;
        var histories = history.findByComplaintIdInOrderByCreatedAtAscIdAsc(ids).stream()
                .collect(Collectors.groupingBy(HistoryEntry::getComplaintId));
        var notes = staff
                ? comments.findByComplaintIdInOrderByCreatedAtAscIdAsc(ids).stream().collect(Collectors.groupingBy(Comment::getComplaintId))
                : Map.<Long, List<Comment>>of();
        return list.stream().map(c -> new ComplaintDto(
                c.getId().toString(), c.getOrganisation().getId().toString(), c.reference(), c.getTitle(), c.getDescription(),
                c.getCategory(), c.getSeverity(), c.getAffectedArea(), c.getWard() == null ? "" : c.getWard(),
                c.getDepartment() == null ? "" : c.getDepartment().getName(), c.getStatus().label,
                c.getAssignee() == null ? "" : c.getAssignee().getName(), c.getReporter().getName(),
                c.getAddress() == null ? "" : c.getAddress(), c.getLat(), c.getLng(),
                c.getCreatedAt().toString(), c.getSlaDeadline().toString(), c.getVersion(),
                // Residents see the progress, not who did what or why.
                histories.getOrDefault(c.getId(), List.of()).stream().map(h -> new HistoryDto(h.getStatus().label,
                        staff ? h.getActor() : "", staff ? h.getNote() : "", h.getCreatedAt().toString())).toList(),
                notes.getOrDefault(c.getId(), List.of()).stream().map(n -> new CommentDto(n.getId().toString(),
                        n.getAuthor().getName(), n.getAuthor().getRole().label, n.getBody(), n.getCreatedAt().toString())).toList(),
                List.of(), List.of()
        )).toList();
    }
}
