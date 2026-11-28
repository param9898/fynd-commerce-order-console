package com.fynd.orderconsole.controller;

import com.fynd.orderconsole.dto.OrderCreateRequest;
import com.fynd.orderconsole.dto.OrderResponse;
import com.fynd.orderconsole.dto.TransitionRequest;
import com.fynd.orderconsole.entity.OrderStatus;
import com.fynd.orderconsole.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(@Valid @RequestBody OrderCreateRequest request) {
        OrderResponse created = orderService.createOrder(request);
        return ResponseEntity
                .created(URI.create("/api/orders/" + created.id()))
                .body(created);
    }

    @GetMapping
    public List<OrderResponse> listOrders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) OrderStatus status
    ) {
        return orderService.listOrders(search, status);
    }

    @GetMapping("/{id}")
    public OrderResponse getOrder(@PathVariable Long id) {
        return orderService.getOrder(id);
    }

    @PostMapping("/{id}/transition")
    @ResponseStatus(HttpStatus.OK)
    public OrderResponse transition(
            @PathVariable Long id,
            @Valid @RequestBody TransitionRequest request
    ) {
        return orderService.transition(id, request.action());
    }
}
