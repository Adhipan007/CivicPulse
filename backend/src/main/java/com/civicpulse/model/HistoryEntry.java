package com.civicpulse.model;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "complaint_history")
@Getter
@Setter
public class HistoryEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long complaintId;
    @Enumerated(EnumType.STRING)
    private Status status;
    private String actor;
    private String note;
    private Instant createdAt;
}
