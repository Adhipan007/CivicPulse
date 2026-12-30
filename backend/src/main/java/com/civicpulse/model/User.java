package com.civicpulse.model;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false) @JoinColumn(name = "organisation_id")
    private Organisation organisation;
    @ManyToOne @JoinColumn(name = "department_id")
    private Department department;
    private String name;
    private String email;
    private String phone;
    private String passwordHash;
    @Enumerated(EnumType.STRING)
    private Role role;
    private String skills;
    private Integer maxOpenTasks;
    private boolean active = true;
    private boolean mustChangePassword;
}
