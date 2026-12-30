package com.bank.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity @Table(name = "customers")
public class Customer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id") private AppUser user;
    private String fullName;
    private LocalDate dateOfBirth;
    private String mobile;
    private String address;
    @Version private long version;

    protected Customer() {}
    public Customer(AppUser user, String fullName, LocalDate dateOfBirth, String mobile, String address) {
        this.user = user;
        this.fullName = fullName;
        this.dateOfBirth = dateOfBirth;
        this.mobile = mobile;
        this.address = address;
    }
    public long getVersion() { return version; }
    public void updateContact(String fullName, String mobile, String address) {
        this.fullName = fullName;
        this.mobile = mobile;
        this.address = address;
    }
    public Long getId() { return id; }
    public AppUser getUser() { return user; }
    public String getFullName() { return fullName; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getMobile() { return mobile; }
    public String getAddress() { return address; }
}
