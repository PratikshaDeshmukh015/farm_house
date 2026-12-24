package com.example.demo.entity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    
    @ManyToOne
    @JoinColumn(name = "farmhouse_id", nullable = false)
    private FarmHouse farmHouse;
    
    @Column(nullable = false)
    private LocalDate startDate;
    
    @Column(nullable = false)
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "time_slot")
    private TimeSlot timeSlot;
    
    @Column(nullable = false)
    private Double totalPrice;
    
    private Integer numberOfGuests;

    private Integer adults;

    private Integer children;

    @Column(name = "booking_type", length = 30)
    private String bookingType;

    @Column(name = "selected_facilities", columnDefinition = "TEXT")
    private String selectedFacilities;

    private Double baseAmount;
    private Double facilitiesAmount;
    private Long discountId;
    private String discountCode;
    private Double discountAmount;
    private Double taxAmount;
    private Double advanceAmount;
    private Double remainingAmount;
    private String paymentMethod;

    private String specialRequirements;
    
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private BookingStatus status = BookingStatus.PENDING; // PENDING, CONFIRMED, CANCELLED
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
    
    public enum BookingStatus {
        PENDING, CONFIRMED, CANCELLED, COMPLETED
    }

    public enum TimeSlot {
        DAY, NIGHT, FULL_DAY,
        AM, PM
    }
}
