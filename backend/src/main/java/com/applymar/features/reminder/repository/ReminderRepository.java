package com.applymar.features.reminder.repository;
import com.applymar.features.reminder.entity.Reminder; import com.applymar.features.reminder.enums.EmailStatus; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import java.time.Instant; import java.util.*;
public interface ReminderRepository extends JpaRepository<Reminder,Long> {
 List<Reminder> findByApplicationUserIdOrderByRemindAtAsc(Long userId);
 Optional<Reminder> findByIdAndApplicationUserId(Long id,Long userId);
 List<Reminder> findByInterviewId(Long interviewId);
 void deleteByApplicationId(Long applicationId);
 void deleteByInterviewId(Long interviewId);
 @Query("select r from Reminder r where r.interview.id=:interviewId and r.minutesBefore=:offset") Optional<Reminder> findAuto(@Param("interviewId") Long interviewId,@Param("offset") Integer offset);
 @Query("select r from Reminder r where r.emailEnabled=true and r.completed=false and r.emailStatus in :statuses and r.remindAt<=:now") List<Reminder> findDueForEmail(@Param("statuses") List<EmailStatus> statuses,@Param("now") Instant now);
}
