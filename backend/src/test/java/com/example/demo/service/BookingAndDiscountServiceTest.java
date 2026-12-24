package com.example.demo.service;

import com.example.demo.dto.BookingDTO;
import com.example.demo.dto.DiscountDTO;
import com.example.demo.entity.Booking;
import com.example.demo.entity.Discount;
import com.example.demo.entity.FarmHouse;
import com.example.demo.entity.User;
import com.example.demo.repository.BookingRepository;
import com.example.demo.repository.DiscountRepository;
import com.example.demo.repository.FarmHouseRepository;
import com.example.demo.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingAndDiscountServiceTest {

    @Mock
    private DiscountRepository discountRepository;
    @Mock
    private FarmHouseRepository farmHouseRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private EmailService emailService;
    @Mock
    private DiscountService mockDiscountService;

    @InjectMocks
    private DiscountService discountService;

    @InjectMocks
    private BookingService bookingService;

    private User makeUser(Long id) {
        User u = new User();
        u.setId(id);
        u.setName("Test User");
        u.setEmail("test@example.com");
        u.setRole(User.Role.ADMIN);
        return u;
    }

    private FarmHouse makeFarmhouse(Long id, double pricePerDay, int maxGuests) {
        FarmHouse fh = new FarmHouse();
        fh.setId(id);
        fh.setName("Estate " + id);
        fh.setPricePerDay(pricePerDay);
        fh.setMaxGuests(maxGuests);
        fh.setAvailable(true);
        fh.setIsApproved(true);
        return fh;
    }

    @Test
    void getDiscountsForFarmhouse_filtersToMatchingAndGlobalAndUsageAvailable() {
        User creator = makeUser(1L);
        FarmHouse fh1 = makeFarmhouse(1L, 5000, 10);
        FarmHouse fh2 = makeFarmhouse(2L, 6000, 12);

        Discount d1 = new Discount();
        d1.setId(10L);
        d1.setTitle("Estate 1 Offer");
        d1.setDiscountType(Discount.DiscountType.PERCENTAGE);
        d1.setDiscountPercent(20.0);
        d1.setFarmhouse(fh1);
        d1.setIsActive(true);
        d1.setCreatedBy(creator);

        Discount d2 = new Discount();
        d2.setId(11L);
        d2.setTitle("Estate 2 Offer");
        d2.setDiscountType(Discount.DiscountType.PERCENTAGE);
        d2.setDiscountPercent(15.0);
        d2.setFarmhouse(fh2);
        d2.setIsActive(true);
        d2.setCreatedBy(creator);

        Discount dGlobal = new Discount();
        dGlobal.setId(12L);
        dGlobal.setTitle("Global Fixed Offer");
        dGlobal.setDiscountType(Discount.DiscountType.FIXED);
        dGlobal.setDiscountPercent(0.0);
        dGlobal.setDiscountValue(500.0);
        dGlobal.setFarmhouse(null);
        dGlobal.setIsActive(true);
        dGlobal.setCreatedBy(creator);

        Discount dExhausted = new Discount();
        dExhausted.setId(13L);
        dExhausted.setTitle("Exhausted Offer");
        dExhausted.setDiscountType(Discount.DiscountType.PERCENTAGE);
        dExhausted.setDiscountPercent(10.0);
        dExhausted.setUsageLimit(5);
        dExhausted.setUsedCount(5);
        dExhausted.setIsActive(true);
        dExhausted.setCreatedBy(creator);

        when(farmHouseRepository.existsById(1L)).thenReturn(true);
        when(discountRepository.findActiveDiscounts(any(LocalDate.class)))
                .thenReturn(List.of(d1, d2, dGlobal, dExhausted));

        List<DiscountDTO> result = discountService.getDiscountsForFarmhouse(1L);
        assertEquals(2, result.size());
        assertTrue(result.stream().anyMatch(d -> d.getId().equals(10L)));
        assertTrue(result.stream().anyMatch(d -> d.getId().equals(12L)));
    }

    @Test
    void validateDiscountForBooking_enforcesMinAmountAndAppliesCap() {
        User creator = makeUser(1L);
        FarmHouse fh1 = makeFarmhouse(1L, 5000, 10);

        Discount d = new Discount();
        d.setId(20L);
        d.setTitle("Weekend 20%");
        d.setDiscountCode("WEEKEND20");
        d.setDiscountType(Discount.DiscountType.PERCENTAGE);
        d.setDiscountPercent(20.0);
        d.setMaxDiscountAmount(1500.0);
        d.setMinBookingAmount(4000.0);
        d.setFarmhouse(fh1);
        d.setIsActive(true);
        d.setCreatedBy(creator);

        when(discountRepository.findByDiscountCodeIgnoreCase("WEEKEND20")).thenReturn(Optional.of(d));

        // Fails below minimum booking amount
        assertThrows(IllegalArgumentException.class, () ->
                discountService.validateDiscountForBooking(1L, null, "WEEKEND20", 3000.0));

        // Passes above minimum and caps at 1500 (20% of 10000 = 2000 -> capped at 1500)
        Map<String, Object> valid = discountService.validateDiscountForBooking(1L, null, "WEEKEND20", 10000.0);
        assertEquals(true, valid.get("valid"));
        assertEquals(1500.0, valid.get("discountAmount"));
    }

    @Test
    void createBooking_calculatesServerPricingAndEnforcesCapacity() {
        User guest = makeUser(5L);
        FarmHouse fh = makeFarmhouse(1L, 5000.0, 6);

        when(userRepository.findById(5L)).thenReturn(Optional.of(guest));
        when(farmHouseRepository.findById(1L)).thenReturn(Optional.of(fh));
        when(bookingRepository.findConflictingBookings(any(), any(), any())).thenReturn(Collections.emptyList());
        when(mockDiscountService.validateAndApplyDiscountForBooking(1L, 10L, "SAVE10", 6200.0)).thenReturn(620.0);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(99L);
            return b;
        });

        BookingDTO dto = new BookingDTO();
        dto.setFarmHouseId(1L);
        dto.setStartDate(LocalDate.now().plusDays(2));
        dto.setEndDate(LocalDate.now().plusDays(3));
        dto.setTimeSlot("FULL_DAY");
        dto.setBookingType("FULL_DAY");
        dto.setNumberOfGuests(4);
        dto.setAdults(3);
        dto.setChildren(1);
        dto.setSelectedFacilities("pool"); // 1200 flat
        dto.setDiscountId(10L);
        dto.setDiscountCode("SAVE10");

        BookingDTO created = bookingService.createBooking(dto, 5L);
        // Base = 5000, Facilities = 1200, Subtotal = 6200, Discount = 620 -> 5580, GST 12% = 670, Total = 6250
        assertEquals(5000.0, created.getBaseAmount());
        assertEquals(1200.0, created.getFacilitiesAmount());
        assertEquals(620.0, created.getDiscountAmount());
        assertEquals(670.0, created.getTaxAmount());
        assertEquals(6250.0, created.getTotalPrice());
        assertEquals(1875.0, created.getAdvanceAmount());
        assertEquals(4375.0, created.getRemainingAmount());

        // Exceeds maxGuests (7 > 6)
        dto.setNumberOfGuests(7);
        assertThrows(RuntimeException.class, () -> bookingService.createBooking(dto, 5L));
    }
}
