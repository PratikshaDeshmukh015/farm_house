package com.example.demo.service;

import com.example.demo.dto.BookingDTO;
import com.example.demo.entity.Booking;
import com.example.demo.entity.FarmHouse;
import com.example.demo.entity.User;
import com.example.demo.repository.BookingRepository;
import com.example.demo.repository.FarmHouseRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import com.example.demo.service.EmailService;

@Service
public class BookingService {
    
    @Autowired
    private BookingRepository bookingRepository;
    
    @Autowired
    private FarmHouseRepository farmHouseRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private EmailService emailService;

    @Autowired
    private DiscountService discountService;

    private static final Map<String, Double> FACILITY_PRICES = Map.of(
        "pool", 1200.0,
        "dining", 1800.0,
        "dj", 2500.0,
        "bonfire", 900.0,
        "bbq", 1500.0,
        "cinema", 1400.0
    );
    
    /**
     * Create a new booking with server-side pricing, discount validation, and double-booking prevention.
     */
    @Transactional
    public BookingDTO createBooking(BookingDTO dto, Long userId) {
        // Validate user
        Optional<User> userOptional = userRepository.findById(userId);
        if (userOptional.isEmpty()) {
            throw new RuntimeException("User not found");
        }
        
        // Validate farm house
        Optional<FarmHouse> farmHouseOptional = farmHouseRepository.findById(dto.getFarmHouseId());
        if (farmHouseOptional.isEmpty()) {
            throw new RuntimeException("Farm house not found");
        }
        
        FarmHouse farmHouse = farmHouseOptional.get();
        
        // Check availability
        if (!farmHouse.getAvailable()) {
            throw new RuntimeException("Farm house is not available");
        }
        
        // Check approval status
        if (farmHouse.getIsApproved() == null || !farmHouse.getIsApproved()) {
            throw new RuntimeException("Farm house is not approved by admin");
        }

        if (dto.getStartDate() == null || dto.getEndDate() == null) {
            throw new RuntimeException("Start date and end date are required");
        }

        if (dto.getStartDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Start date cannot be in the past");
        }

        if (dto.getEndDate().isBefore(dto.getStartDate())) {
            throw new RuntimeException("End date cannot be before start date");
        }

        Booking.TimeSlot timeSlot = parseTimeSlot(dto.getTimeSlot());

        // Enforce guest capacity
        int totalGuests = dto.getNumberOfGuests() != null ? dto.getNumberOfGuests()
                : ((dto.getAdults() != null ? dto.getAdults() : 1) + (dto.getChildren() != null ? dto.getChildren() : 0));
        if (totalGuests < 1) {
            throw new RuntimeException("At least 1 guest is required for a booking");
        }
        if (farmHouse.getMaxGuests() != null && totalGuests > farmHouse.getMaxGuests()) {
            throw new RuntimeException("Total guests (" + totalGuests + ") exceeds maximum capacity of " + farmHouse.getMaxGuests() + " guests for this farmhouse");
        }
        
        // Check date conflicts
        List<Booking> conflicts = bookingRepository.findConflictingBookings(
            dto.getFarmHouseId(),
            dto.getStartDate(),
            dto.getEndDate()
        );
        
        if (conflicts.stream().anyMatch(booking -> slotsOverlap(booking.getTimeSlot(), timeSlot))) {
            throw new RuntimeException("Farm house is already booked for these dates and time slot");
        }
        
        // Server-side pricing calculation (consistent with frontend)
        boolean isDayPicnic = "DAY_PICNIC".equalsIgnoreCase(dto.getBookingType())
                || (dto.getBookingType() == null && (timeSlot == Booking.TimeSlot.DAY || timeSlot == Booking.TimeSlot.AM));
        long numberOfDays = isDayPicnic
                ? 1L
                : Math.max(1L, ChronoUnit.DAYS.between(dto.getStartDate(), dto.getEndDate()));

        double rateMultiplier = resolveRateMultiplier(dto.getBookingType(), timeSlot);
        double baseAmount = Math.round(farmHouse.getPricePerDay() * rateMultiplier * numberOfDays);
        double facilitiesAmount = calculateFacilitiesAmount(dto.getSelectedFacilities(), totalGuests, numberOfDays, dto.getFacilitiesAmount());
        double subtotal = baseAmount + facilitiesAmount;

        // Re-validate discount on backend if provided
        double discountAmount = 0.0;
        if (dto.getDiscountId() != null || (dto.getDiscountCode() != null && !dto.getDiscountCode().isBlank())) {
            discountAmount = discountService.validateAndApplyDiscountForBooking(
                farmHouse.getId(),
                dto.getDiscountId(),
                dto.getDiscountCode(),
                subtotal
            );
        }

        double discountedTotal = Math.max(0.0, subtotal - discountAmount);
        double taxAmount = Math.round(discountedTotal * 0.12);
        double totalPrice = discountedTotal + taxAmount;
        double advanceAmount = Math.round(totalPrice * 0.30);
        double remainingAmount = totalPrice - advanceAmount;
        
        // Create booking
        Booking booking = new Booking();
        booking.setUser(userOptional.get());
        booking.setFarmHouse(farmHouse);
        booking.setStartDate(dto.getStartDate());
        booking.setEndDate(dto.getEndDate());
        booking.setTimeSlot(timeSlot);
        booking.setBookingType(dto.getBookingType());
        booking.setNumberOfGuests(totalGuests);
        booking.setAdults(dto.getAdults() != null ? dto.getAdults() : totalGuests);
        booking.setChildren(dto.getChildren() != null ? dto.getChildren() : 0);
        booking.setSelectedFacilities(dto.getSelectedFacilities());
        booking.setBaseAmount(baseAmount);
        booking.setFacilitiesAmount(facilitiesAmount);
        booking.setDiscountId(dto.getDiscountId());
        booking.setDiscountCode(dto.getDiscountCode() != null ? dto.getDiscountCode().trim().toUpperCase() : null);
        booking.setDiscountAmount(discountAmount);
        booking.setTaxAmount(taxAmount);
        booking.setTotalPrice(totalPrice);
        booking.setAdvanceAmount(advanceAmount);
        booking.setRemainingAmount(remainingAmount);
        booking.setPaymentMethod(dto.getPaymentMethod());
        booking.setSpecialRequirements(dto.getSpecialRequirements());
        booking.setStatus(Booking.BookingStatus.PENDING);
        
        Booking savedBooking = bookingRepository.save(booking);
        try {
            emailService.sendBookingConfirmationEmail(userOptional.get(), savedBooking);
        } catch (Exception e) {
            System.err.println("Failed to send booking confirmation email: " + e.getMessage());
        }
        return convertToDTO(savedBooking);
    }
    
    /**
     * Get booking by ID
     */
    public BookingDTO getBookingById(Long bookingId) {
        Optional<Booking> booking = bookingRepository.findById(bookingId);
        if (booking.isEmpty()) {
            throw new RuntimeException("Booking not found");
        }
        return convertToDTO(booking.get());
    }
    
    /**
     * Get bookings by user
     */
    public List<BookingDTO> getBookingsByUser(Long userId) {
        Optional<User> user = userRepository.findById(userId);
        if (user.isEmpty()) {
            throw new RuntimeException("User not found");
        }
        
        List<Booking> bookings = bookingRepository.findByUser(user.get());
        return bookings.stream().map(this::convertToDTO).collect(Collectors.toList());
    }
    
    /**
     * Get bookings by farm house
     */
    public List<BookingDTO> getBookingsByFarmHouse(Long farmHouseId) {
        Optional<FarmHouse> farmHouse = farmHouseRepository.findById(farmHouseId);
        if (farmHouse.isEmpty()) {
            throw new RuntimeException("Farm house not found");
        }
        
        List<Booking> bookings = bookingRepository.findByFarmHouse(farmHouse.get());
        return bookings.stream().map(this::convertToDTO).collect(Collectors.toList());
    }
    
    /**
     * Get all bookings
     */
    public List<BookingDTO> getAllBookings() {
        List<Booking> bookings = bookingRepository.findAll();
        return bookings.stream().map(this::convertToDTO).collect(Collectors.toList());
    }
    
    /**
     * Confirm booking (after payment)
     */
    public BookingDTO confirmBooking(Long bookingId) {
        Optional<Booking> bookingOptional = bookingRepository.findById(bookingId);
        if (bookingOptional.isEmpty()) {
            throw new RuntimeException("Booking not found");
        }
        
        Booking booking = bookingOptional.get();
        booking.setStatus(Booking.BookingStatus.CONFIRMED);
        Booking updatedBooking = bookingRepository.save(booking);
        return convertToDTO(updatedBooking);
    }
    
    /**
     * Cancel booking
     */
    public BookingDTO cancelBooking(Long bookingId) {
        Optional<Booking> bookingOptional = bookingRepository.findById(bookingId);
        if (bookingOptional.isEmpty()) {
            throw new RuntimeException("Booking not found");
        }
        
        Booking booking = bookingOptional.get();
        if (booking.getStatus() == Booking.BookingStatus.CANCELLED) {
            throw new RuntimeException("Booking is already cancelled");
        }

        if (booking.getStatus() == Booking.BookingStatus.COMPLETED) {
            throw new RuntimeException("Completed bookings cannot be cancelled");
        }

        LocalTime shiftStart = booking.getTimeSlot() == Booking.TimeSlot.PM
            ? LocalTime.of(18, 0)
            : LocalTime.of(6, 0);
        LocalDateTime cancellationDeadline = LocalDateTime.of(booking.getStartDate(), shiftStart).minusHours(6);
        if (!LocalDateTime.now().isBefore(cancellationDeadline)) {
            throw new RuntimeException("Bookings can only be cancelled at least 6 hours before the shift starts");
        }
        
        booking.setStatus(Booking.BookingStatus.CANCELLED);
        Booking cancelledBooking = bookingRepository.save(booking);
        return convertToDTO(cancelledBooking);
    }
    
    /**
     * Check availability for date range
     */
    public boolean isAvailable(Long farmHouseId, LocalDate startDate, LocalDate endDate, String requestedTimeSlot) {
        Booking.TimeSlot timeSlot = parseTimeSlot(requestedTimeSlot);
        List<Booking> conflicts = bookingRepository.findConflictingBookings(
            farmHouseId, startDate, endDate
        );
        return conflicts.stream().noneMatch(booking -> slotsOverlap(booking.getTimeSlot(), timeSlot));
    }

    /**
     * Returns non-cancelled booked date ranges and time slots for the interactive calendar.
     */
    public List<Map<String, Object>> getBookedCalendarSlots(Long farmHouseId) {
        FarmHouse farmHouse = farmHouseRepository.findById(farmHouseId)
                .orElseThrow(() -> new RuntimeException("Farm house not found"));
        return bookingRepository.findByFarmHouse(farmHouse).stream()
                .filter(b -> b.getStatus() != Booking.BookingStatus.CANCELLED)
                .map(b -> {
                    Map<String, Object> slot = new HashMap<>();
                    slot.put("startDate", b.getStartDate().toString());
                    slot.put("endDate", b.getEndDate().toString());
                    slot.put("timeSlot", b.getTimeSlot() != null ? b.getTimeSlot().name() : "FULL_DAY");
                    slot.put("status", b.getStatus().name());
                    return slot;
                })
                .collect(Collectors.toList());
    }

    private double resolveRateMultiplier(String bookingType, Booking.TimeSlot timeSlot) {
        if ("DAY_PICNIC".equalsIgnoreCase(bookingType)) return 0.60;
        if ("NIGHT_STAY".equalsIgnoreCase(bookingType)) return 0.75;
        if ("FULL_DAY".equalsIgnoreCase(bookingType)) return 1.00;
        if (timeSlot == Booking.TimeSlot.DAY || timeSlot == Booking.TimeSlot.AM) return 0.60;
        if (timeSlot == Booking.TimeSlot.NIGHT || timeSlot == Booking.TimeSlot.PM) return 0.75;
        return 1.00;
    }

    private double calculateFacilitiesAmount(String selectedFacilities, int totalGuests, long nights, Double fallbackAmount) {
        if (selectedFacilities == null || selectedFacilities.isBlank()) {
            return fallbackAmount != null && fallbackAmount > 0 ? fallbackAmount : 0.0;
        }
        double sum = 0.0;
        for (String raw : selectedFacilities.split(",")) {
            String key = raw.trim().toLowerCase();
            Double unitPrice = FACILITY_PRICES.get(key);
            if (unitPrice != null) {
                if ("dining".equals(key)) {
                    sum += unitPrice * totalGuests * nights;
                } else {
                    sum += unitPrice;
                }
            }
        }
        return sum;
    }

    private Booking.TimeSlot parseTimeSlot(String timeSlot) {
        if (timeSlot == null || timeSlot.isBlank()) {
            throw new RuntimeException("Time slot must be AM or PM (or FULL_DAY)");
        }
        String requestedSlot = timeSlot.toUpperCase();
        if ("AM".equals(requestedSlot)) {
            return Booking.TimeSlot.DAY;
        }
        if ("PM".equals(requestedSlot)) {
            return Booking.TimeSlot.NIGHT;
        }
        try {
            return Booking.TimeSlot.valueOf(requestedSlot);
        } catch (IllegalArgumentException exception) {
            throw new RuntimeException("Booking type must be DAY, NIGHT, or FULL_DAY");
        }
    }

    private boolean slotsOverlap(Booking.TimeSlot existingSlot, Booking.TimeSlot requestedSlot) {
        if (existingSlot == null || existingSlot == Booking.TimeSlot.FULL_DAY || requestedSlot == Booking.TimeSlot.FULL_DAY) {
            return true;
        }
        return normalizeSlot(existingSlot) == normalizeSlot(requestedSlot);
    }

    private Booking.TimeSlot normalizeSlot(Booking.TimeSlot slot) {
        return slot == Booking.TimeSlot.AM ? Booking.TimeSlot.DAY
            : slot == Booking.TimeSlot.PM ? Booking.TimeSlot.NIGHT : slot;
    }
    
    /**
     * Convert Booking entity to DTO
     */
    private BookingDTO convertToDTO(Booking booking) {
        BookingDTO dto = new BookingDTO();
        dto.setId(booking.getId());
        dto.setUserId(booking.getUser().getId());
        dto.setUserName(booking.getUser().getName());
        dto.setFarmHouseId(booking.getFarmHouse().getId());
        dto.setFarmHouseName(booking.getFarmHouse().getName());
        dto.setStartDate(booking.getStartDate());
        dto.setEndDate(booking.getEndDate());
        dto.setTimeSlot(booking.getTimeSlot() == null ? null : booking.getTimeSlot().name());
        dto.setBookingType(booking.getBookingType());
        dto.setTotalPrice(booking.getTotalPrice());
        dto.setNumberOfGuests(booking.getNumberOfGuests());
        dto.setAdults(booking.getAdults());
        dto.setChildren(booking.getChildren());
        dto.setSelectedFacilities(booking.getSelectedFacilities());
        dto.setBaseAmount(booking.getBaseAmount());
        dto.setFacilitiesAmount(booking.getFacilitiesAmount());
        dto.setDiscountId(booking.getDiscountId());
        dto.setDiscountCode(booking.getDiscountCode());
        dto.setDiscountAmount(booking.getDiscountAmount());
        dto.setTaxAmount(booking.getTaxAmount());
        dto.setAdvanceAmount(booking.getAdvanceAmount());
        dto.setRemainingAmount(booking.getRemainingAmount());
        dto.setPaymentMethod(booking.getPaymentMethod());
        dto.setSpecialRequirements(booking.getSpecialRequirements());
        dto.setStatus(booking.getStatus().toString());
        return dto;
    }
}
