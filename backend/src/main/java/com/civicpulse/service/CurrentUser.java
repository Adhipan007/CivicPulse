package com.civicpulse.service;

import com.civicpulse.model.User;
import com.civicpulse.repo.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {
    private final UserRepository users;

    public CurrentUser(UserRepository users) { this.users = users; }

    public User get() {
        Long id = (Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return users.findById(id).orElseThrow();
    }
}
