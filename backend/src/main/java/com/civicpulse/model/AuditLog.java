package com.civicpulse.model;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "audit_logs")
@Getter
@Setter
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long organisationId;
    private String actor;
    private String actorRole;
    private String action;
    private String entity;
    private String entityRef;
    private String oldValue;
    private String newValue;
    private Instant createdAt;
}
