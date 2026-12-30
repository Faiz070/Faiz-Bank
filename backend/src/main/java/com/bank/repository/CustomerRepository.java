package com.bank.repository;

import com.bank.entity.Customer;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    boolean existsByMobile(String mobile);

    @EntityGraph(attributePaths = "user")
    Optional<Customer> findByUserId(Long userId);
}
