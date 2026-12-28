package com.applymar.features.calendar.dto;
import java.time.Instant;
public class CalendarDtos {public record CalendarEvent(String id,Long referenceId,Long applicationId,String title,String type,Instant startAt,boolean completed) {}}
