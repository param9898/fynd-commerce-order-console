package com.fynd.orderconsole.dto;

import jakarta.validation.constraints.NotNull;

public record TransitionRequest(
        @NotNull(message = "action is required")
        TransitionAction action
) {
    public enum TransitionAction {
        PACK,
        SHIP,
        CANCEL
    }
}
