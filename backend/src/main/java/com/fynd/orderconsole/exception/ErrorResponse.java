package com.fynd.orderconsole.exception;

import lombok.Builder;

import java.time.Instant;
import java.util.List;

@Builder
public record ErrorResponse(
        Instant timestamp,
        int status,
        String code,
        String message,
        List<String> details
) {
}
