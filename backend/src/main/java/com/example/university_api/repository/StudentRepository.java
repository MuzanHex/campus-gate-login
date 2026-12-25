package com.example.university_api.repository;

import com.example.university_api.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    boolean existsByRegistrationOrEmailOrUsername(String registration, String email, String username);

    Optional<Student> findByRegistrationAndUsernameAndPassword(String registration, String username, String password);
    Optional<Student> findByRegistrationAndEmailAndPassword(String registration, String email, String password);
}