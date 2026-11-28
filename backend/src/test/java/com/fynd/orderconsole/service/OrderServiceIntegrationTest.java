package com.fynd.orderconsole.service;

import com.fynd.orderconsole.dto.OrderCreateRequest;
import com.fynd.orderconsole.dto.OrderItemRequest;
import com.fynd.orderconsole.dto.OrderResponse;
import com.fynd.orderconsole.dto.TransitionRequest;
import com.fynd.orderconsole.entity.OrderStatus;
import com.fynd.orderconsole.entity.Product;
import com.fynd.orderconsole.exception.BusinessException;
import com.fynd.orderconsole.repository.OrderRepository;
import com.fynd.orderconsole.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class OrderServiceIntegrationTest {

    @Autowired
    private OrderService orderService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    private Product productInStock;
    private Product productOutOfStock;

    @BeforeEach
    void setUp() {
        orderRepository.deleteAll();
        productRepository.deleteAll();

        productInStock = productRepository.save(Product.builder()
                .name("Test Product In Stock")
                .price(new BigDecimal("100.00"))
                .stock(10)
                .build());

        productOutOfStock = productRepository.save(Product.builder()
                .name("Test Product Out Of Stock")
                .price(new BigDecimal("200.00"))
                .stock(0)
                .build());
    }

    @Test
    @DisplayName("Successful placement deducts stock atomically and persists the order")
    void shouldCreateOrderAndDeductStock() {
        OrderCreateRequest request = new OrderCreateRequest(List.of(
                new OrderItemRequest(productInStock.getId(), 3)
        ));

        OrderResponse created = orderService.createOrder(request);

        assertThat(created.id()).isNotNull();
        assertThat(created.reference()).startsWith("ORD-");
        assertThat(created.status()).isEqualTo(OrderStatus.PLACED);
        assertThat(created.totalAmount()).isEqualByComparingTo("300.00");
        assertThat(created.items()).hasSize(1);
        assertThat(created.items().get(0).quantity()).isEqualTo(3);
        assertThat(created.items().get(0).priceAtOrder()).isEqualByComparingTo("100.00");
        assertThat(created.items().get(0).lineTotal()).isEqualByComparingTo("300.00");

        Product reloaded = productRepository.findById(productInStock.getId()).orElseThrow();
        assertThat(reloaded.getStock())
                .as("Stock should be deducted by the ordered quantity")
                .isEqualTo(7);

        assertThat(orderRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("Insufficient stock on any line rejects the whole order and leaves all stock unchanged")
    void shouldRejectMultiItemOrderIfAnyItemLacksStockAndLeaveStockUnchanged() {
        OrderCreateRequest request = new OrderCreateRequest(List.of(
                new OrderItemRequest(productInStock.getId(), 2),
                new OrderItemRequest(productOutOfStock.getId(), 1)
        ));

        assertThatThrownBy(() -> orderService.createOrder(request))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getCode()).isEqualTo("INSUFFICIENT_STOCK");
                    assertThat(be.getMessage()).contains("Test Product Out Of Stock");
                });

        Product reloadedInStock = productRepository.findById(productInStock.getId()).orElseThrow();
        assertThat(reloadedInStock.getStock())
                .as("In-stock product must not be deducted when a sibling line fails")
                .isEqualTo(10);

        Product reloadedOutOfStock = productRepository.findById(productOutOfStock.getId()).orElseThrow();
        assertThat(reloadedOutOfStock.getStock())
                .as("Out-of-stock product must remain at zero")
                .isEqualTo(0);

        assertThat(orderRepository.count())
                .as("No order should be persisted when any line fails stock check")
                .isEqualTo(0);
    }

    @Test
    @DisplayName("Server rejects skipped state transition (PLACED cannot jump to SHIPPED)")
    void shouldRejectInvalidStateTransition() {
        OrderCreateRequest request = new OrderCreateRequest(List.of(
                new OrderItemRequest(productInStock.getId(), 1)
        ));
        OrderResponse created = orderService.createOrder(request);

        assertThat(created.status()).isEqualTo(OrderStatus.PLACED);

        assertThatThrownBy(() -> orderService.transition(created.id(), TransitionRequest.TransitionAction.SHIP))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getCode()).isEqualTo("INVALID_TRANSITION");
                    assertThat(be.getMessage()).contains("PLACED");
                });

        OrderResponse reloaded = orderService.getOrder(created.id());
        assertThat(reloaded.status())
                .as("Status must remain PLACED after a rejected transition")
                .isEqualTo(OrderStatus.PLACED);
    }
}
