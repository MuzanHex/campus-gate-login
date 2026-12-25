package com.example.university_api.service;

import com.example.university_api.dto.SignInDto;
import com.example.university_api.dto.SignUpDto;
import com.example.university_api.entity.Student;
import java.util.List;

public interface IStudentService {
    Student registerStudent(SignUpDto signUpDto);
    Student authenticateStudent(SignInDto signInDto);
    List<Student> getAllStudents();
}