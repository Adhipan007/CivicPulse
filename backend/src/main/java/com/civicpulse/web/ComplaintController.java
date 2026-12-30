package com.civicpulse.web;

import com.civicpulse.model.Status;
import com.civicpulse.service.ComplaintService;
import com.civicpulse.service.ComplaintService.ComplaintDto;
import com.civicpulse.service.ComplaintService.NewIssue;
import com.civicpulse.service.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/complaints")
public class ComplaintController {
    record Report(@NotBlank @Size(max = 200) String title, @NotBlank @Size(max = 2000) String description,
                  @NotBlank @Size(max = 100) String category, @NotNull @Pattern(regexp = "Low|Medium|High|Critical") String severity,
                  @Size(max = 100) String affectedArea, @Size(max = 150) String ward, @Size(max = 300) String address,
                  @DecimalMin("-90") @DecimalMax("90") Double lat, @DecimalMin("-180") @DecimalMax("180") Double lng) {}
    record Move(@NotNull Status status, @Size(max = 500) String note) {}
    record Assign(@NotNull Long officerId, @Size(max = 500) String reason) {}
    record Note(@NotBlank @Size(max = 1000) String text) {}

    private final ComplaintService service;
    private final CurrentUser current;

    ComplaintController(ComplaintService service, CurrentUser current) {
        this.service = service;
        this.current = current;
    }

    @GetMapping
    public List<ComplaintDto> list() {
        return service.list(current.get());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ComplaintDto report(@Valid @RequestBody Report r) {
        return service.create(current.get(), new NewIssue(r.title(), r.description(), r.category(), r.severity(),
                r.affectedArea(), r.ward(), r.address(), r.lat(), r.lng()));
    }

    @PatchMapping("/{id}/status")
    public ComplaintDto move(@PathVariable Long id, @Valid @RequestBody Move body,
                      @RequestHeader(value = "If-Match", required = false) Long version) {
        return service.transition(current.get(), id, body.status(), body.note(), version);
    }

    @PostMapping("/{id}/assignments")
    public ComplaintDto assign(@PathVariable Long id, @Valid @RequestBody Assign body,
                        @RequestHeader(value = "If-Match", required = false) Long version) {
        return service.assign(current.get(), id, body.officerId(), body.reason(), version);
    }

    @PostMapping("/{id}/comments")
    public ComplaintDto comment(@PathVariable Long id, @Valid @RequestBody Note body) {
        return service.comment(current.get(), id, body.text());
    }
}
