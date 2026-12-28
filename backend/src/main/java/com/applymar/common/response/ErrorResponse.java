package com.applymar.common.response;

import java.util.Map;

public record ErrorResponse(boolean success, String message, Object data, Map<String, String> errors) {}
