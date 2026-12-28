package com.applymar.features.interview.repository;
import com.applymar.features.interview.entity.*; import org.springframework.data.jpa.repository.*; import java.util.*;
public interface InterviewQuestionRepository extends JpaRepository<InterviewQuestion,Long> { List<InterviewQuestion> findByInterviewIdOrderByCreatedAtDesc(Long interviewId); Optional<InterviewQuestion> findByIdAndInterviewApplicationUserId(Long id,Long userId); void deleteByInterviewId(Long interviewId); }
