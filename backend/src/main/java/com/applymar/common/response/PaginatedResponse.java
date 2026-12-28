package com.applymar.common.response;

import java.util.List;

public record PaginatedResponse<T>(List<T> items, int page, int size, long totalElements, int totalPages) {}
