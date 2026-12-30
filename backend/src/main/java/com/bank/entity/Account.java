package com.bank.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity @Table(name = "accounts")
public class Account {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String accountNumber;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "customer_id") private Customer customer;
    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.ENUM) private AccountKind kind;
    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.ENUM) private AccountType type;
    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.ENUM) private AccountStatus status;
    @Column(precision = 19, scale = 2) private BigDecimal balance;
    @Version private long version;
    @Column(insertable = false, updatable = false) private java.time.LocalDateTime createdAt;

    protected Account() {}
    public Account(String accountNumber, Customer customer, AccountType type) {
        this.accountNumber = accountNumber;
        this.customer = customer;
        this.type = type;
        this.kind = AccountKind.CUSTOMER;
        this.status = AccountStatus.ACTIVE;
        this.balance = new BigDecimal("0.00");
    }
    public java.time.LocalDateTime getCreatedAt() { return createdAt; }
    public String getAccountNumber() { return accountNumber; }
    public AccountType getType() { return type; }
    public AccountStatus getStatus() { return status; }
}
