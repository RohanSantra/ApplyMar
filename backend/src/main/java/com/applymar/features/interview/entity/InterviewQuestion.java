package com.applymar.features.interview.entity;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;

@Entity @Table(name="interview_questions",indexes=@Index(name="idx_question_interview",columnList="interview_id"))
@Getter @Setter @NoArgsConstructor
public class InterviewQuestion {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="interview_id",nullable=false) private Interview interview;
 @Column(nullable=false,length=1000) private String question;
 @Column(length=5000) private String answer;
 @Column(name="improved_answer",length=5000) private String improvedAnswer;
 @Column(length=50) private String category;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt=Instant.now();
}
