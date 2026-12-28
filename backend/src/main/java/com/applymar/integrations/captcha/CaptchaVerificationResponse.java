package com.applymar.integrations.captcha;
import com.fasterxml.jackson.annotation.JsonProperty; import java.util.*;
public record CaptchaVerificationResponse(boolean success, String hostname, @JsonProperty("challenge_ts") String challengeTs, @JsonProperty("error-codes") List<String> errorCodes) {}
