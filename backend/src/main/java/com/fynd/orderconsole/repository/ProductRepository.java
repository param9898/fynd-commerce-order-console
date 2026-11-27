package com.fynd.orderconsole.repository;

import com.fynd.orderconsole.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {
}
