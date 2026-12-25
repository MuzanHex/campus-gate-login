package com.example.university_api.service.impl;

import com.example.university_api.dto.SignInDto;
import com.example.university_api.dto.SignUpDto;
import com.example.university_api.entity.Student;
import com.example.university_api.repository.StudentRepository;
import com.example.university_api.service.IStudentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class StudentServiceImpl implements IStudentService {

    @Autowired
    private StudentRepository studentRepository;

    @Override
    public Student registerStudent(SignUpDto dto) {
        if (!dto.getPassword().equals(dto.getConfirmPassword())) {
            throw new IllegalArgumentException("Passwords do not match");
        }

        if (studentRepository.existsByRegistrationOrEmailOrUsername(dto.getRegistration(), dto.getEmail(), dto.getUsername())) {
            throw new IllegalArgumentException("Student with this registration, email, or username already exists");
        }

        Student student = new Student();
        student.setRegistration(dto.getRegistration());
        student.setUsername(dto.getUsername());
        student.setEmail(dto.getEmail());
        student.setPassword(dto.getPassword()); // In production, hash this using BCrypt!

        return studentRepository.save(student);
    }

    @Override
    public Student authenticateStudent(SignInDto dto) {
        Optional<Student> student = studentRepository.findByRegistrationAndUsernameAndPassword(
                dto.getRegistration(), dto.getUsernameOrEmail(), dto.getPassword());

        if (student.isEmpty()) {
            student = studentRepository.findByRegistrationAndEmailAndPassword(
                    dto.getRegistration(), dto.getUsernameOrEmail(), dto.getPassword());
        }

        return student.orElseThrow(() -> new IllegalArgumentException("Invalid credentials"));
    }

    @Override
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }
}