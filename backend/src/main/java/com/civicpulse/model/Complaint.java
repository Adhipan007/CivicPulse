package com.civicpulse.model;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "complaints")
@Getter
@Setter
public class Complaint {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false) @JoinColumn(name = "organisation_id")
    private Organisation organisation;
    @ManyToOne @JoinColumn(name = "department_id")
    private Department department;
    @ManyToOne(optional = false) @JoinColumn(name = "reporter_id")
    private User reporter;
    @ManyToOne @JoinColumn(name = "assignee_id")
    private User assignee;
    private String title;
    private String description;
    private String category;
    private String severity;
    private String affectedArea;
    private String ward;
    private String address;
    private Double lat;
    private Double lng;
    @Enumerated(EnumType.STRING)
    private Status status;
    private Instant createdAt;
    private Instant slaDeadline;
    /** Stops two people overwriting each other's changes. */
    @Version
    private Long version;

    public String reference() {
        return "%s-%05d".formatted(organisation.getShortCode(), id);
    }
}
