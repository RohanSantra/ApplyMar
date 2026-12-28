package com.applymar.common.util;

import java.time.*;

public final class DateUtils {
    private DateUtils() {}
    public static ZoneId zone(String timezone) {
        try { return ZoneId.of(timezone == null ? "Asia/Kolkata" : timezone); }
        catch (Exception e) { return ZoneId.of("Asia/Kolkata"); }
    }
    public static LocalDate today(String timezone) { return Instant.now().atZone(zone(timezone)).toLocalDate(); }
    public static Instant utcNow() { return Instant.now(); }
}
