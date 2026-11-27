package com.fynd.orderconsole.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record OrderCreateRequest(
        @NotEmpty(message = "items must contain at least one line")
        @Valid
        List<OrderItemRequest> items
) {
}
