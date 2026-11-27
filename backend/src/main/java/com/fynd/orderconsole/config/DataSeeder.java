package com.fynd.orderconsole.config;

import com.fynd.orderconsole.entity.Product;
import com.fynd.orderconsole.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            return;
        }

        List<Product> seedProducts = List.of(
                Product.builder().name("Classic Cotton T-Shirt").price(new BigDecimal("499.00")).stock(25).build(),
                Product.builder().name("Denim Jeans").price(new BigDecimal("1299.00")).stock(15).build(),
                Product.builder().name("Leather Wallet").price(new BigDecimal("899.00")).stock(10).build(),
                Product.builder().name("Canvas Sneakers").price(new BigDecimal("1799.00")).stock(5).build(),
                Product.builder().name("Limited Edition Watch").price(new BigDecimal("4999.00")).stock(0).build()
        );

        productRepository.saveAll(seedProducts);
    }
}
