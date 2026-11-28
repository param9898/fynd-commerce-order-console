package com.fynd.orderconsole.service;

import com.fynd.orderconsole.dto.OrderCreateRequest;
import com.fynd.orderconsole.dto.OrderItemRequest;
import com.fynd.orderconsole.dto.OrderResponse;
import com.fynd.orderconsole.dto.TransitionRequest;
import com.fynd.orderconsole.entity.Order;
import com.fynd.orderconsole.entity.OrderItem;
import com.fynd.orderconsole.entity.OrderStatus;
import com.fynd.orderconsole.entity.Product;
import com.fynd.orderconsole.exception.BusinessException;
import com.fynd.orderconsole.repository.OrderRepository;
import com.fynd.orderconsole.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    @Transactional
    public OrderResponse createOrder(OrderCreateRequest request) {
        Map<Long, Product> productsById = loadProductsForRequest(request.items());

        List<OrderItem> items = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        for (OrderItemRequest line : request.items()) {
            Product product = productsById.get(line.productId());

            if (product.getStock() < line.quantity()) {
                throw BusinessException.conflict(
                        "INSUFFICIENT_STOCK",
                        "Product '" + product.getName() + "' has " + product.getStock()
                                + " in stock, requested " + line.quantity()
                );
            }

            product.setStock(product.getStock() - line.quantity());

            OrderItem orderItem = OrderItem.builder()
                    .product(product)
                    .quantity(line.quantity())
                    .priceAtOrder(product.getPrice())
                    .build();

            items.add(orderItem);
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(line.quantity())));
        }

        Order order = Order.builder()
                .reference(generateReference())
                .status(OrderStatus.PLACED)
                .totalAmount(total)
                .createdAt(Instant.now())
                .items(new ArrayList<>())
                .build();

        for (OrderItem item : items) {
            item.setOrder(order);
            order.getItems().add(item);
        }

        Order saved = orderRepository.save(order);
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrders(String search, OrderStatus status) {
        List<Order> orders;

        if (search != null && !search.isBlank()) {
            orders = orderRepository.findByReference(search.trim())
                    .map(List::of)
                    .orElse(List.of());
        } else if (status != null) {
            orders = orderRepository.findByStatusOrderByCreatedAtDesc(status);
        } else {
            orders = orderRepository.findAllByOrderByCreatedAtDesc();
        }

        return orders.stream().map(OrderResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound(
                        "ORDER_NOT_FOUND",
                        "Order with id " + id + " not found"
                ));
        return OrderResponse.from(order);
    }

    @Transactional
    public OrderResponse transition(Long id, TransitionRequest.TransitionAction action) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound(
                        "ORDER_NOT_FOUND",
                        "Order with id " + id + " not found"
                ));

        OrderStatus current = order.getStatus();

        switch (action) {
            case PACK -> transitionToPacked(order, current);
            case SHIP -> transitionToShipped(order, current);
            case CANCEL -> cancelOrder(order, current);
        }

        return OrderResponse.from(order);
    }

    private void transitionToPacked(Order order, OrderStatus current) {
        if (current != OrderStatus.PLACED) {
            throw BusinessException.conflict(
                    "INVALID_TRANSITION",
                    "Cannot pack an order in status " + current + " (must be PLACED)"
            );
        }
        order.setStatus(OrderStatus.PACKED);
    }

    private void transitionToShipped(Order order, OrderStatus current) {
        if (current != OrderStatus.PACKED) {
            throw BusinessException.conflict(
                    "INVALID_TRANSITION",
                    "Cannot ship an order in status " + current + " (must be PACKED)"
            );
        }
        order.setStatus(OrderStatus.SHIPPED);
    }

    private void cancelOrder(Order order, OrderStatus current) {
        if (current == OrderStatus.CANCELLED) {
            return;
        }
        if (current != OrderStatus.PLACED && current != OrderStatus.PACKED) {
            throw BusinessException.conflict(
                    "INVALID_TRANSITION",
                    "Cannot cancel an order in status " + current + " (only PLACED or PACKED)"
            );
        }

        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            product.setStock(product.getStock() + item.getQuantity());
        }

        order.setStatus(OrderStatus.CANCELLED);
    }

    private Map<Long, Product> loadProductsForRequest(List<OrderItemRequest> items) {
        Set<Long> productIds = items.stream()
                .map(OrderItemRequest::productId)
                .collect(Collectors.toSet());

        Map<Long, Product> productsById = productRepository.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        for (Long id : productIds) {
            if (!productsById.containsKey(id)) {
                throw BusinessException.notFound(
                        "PRODUCT_NOT_FOUND",
                        "Product with id " + id + " not found"
                );
            }
        }
        return productsById;
    }

    private String generateReference() {
        return "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}
