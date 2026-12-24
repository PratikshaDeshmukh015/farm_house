package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BookingDTO {
    private Long id;
    private Long userId;
    private String userName;
    private Long farmHouseId;
    private String farmHouseName;
    private LocalDate startDate;
    private LocalDate endDate;
    private String timeSlot;
    private Double totalPrice;
    private Integer numberOfGuests;
    private Integer adults;
    private Integer children;
    private String bookingType;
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
    private String status;
}
