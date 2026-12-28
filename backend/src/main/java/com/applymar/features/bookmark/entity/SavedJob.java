package com.applymar.features.bookmark.entity;
import com.applymar.features.job.entity.Job; import com.applymar.features.user.entity.User;
import jakarta.persistence.*; import lombok.*; import java.time.Instant;
@Entity @Table(name="saved_jobs",uniqueConstraints=@UniqueConstraint(name="uk_saved_job",columnNames={"user_id","job_id"}))
@Getter @Setter @NoArgsConstructor
public class SavedJob {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id",nullable=false) private User user;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="job_id",nullable=false) private Job job;
 @Column(name="saved_at",nullable=false,updatable=false) private Instant savedAt=Instant.now();
}
