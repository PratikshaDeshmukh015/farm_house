package com.example.demo.service;

import com.example.demo.dto.CreateReviewDTO;
import com.example.demo.dto.ReviewDTO;
import com.example.demo.entity.Booking;
import com.example.demo.entity.FarmHouse;
import com.example.demo.entity.Review;
import com.example.demo.entity.User;
import com.example.demo.repository.BookingRepository;
import com.example.demo.repository.FarmHouseRepository;
import com.example.demo.repository.ReviewRepository;
import com.example.demo.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private FarmHouseRepository farmHouseRepository;

    @InjectMocks
    private ReviewService reviewService;

    @Test
    void createReview_rejectsCustomerWithoutCompletedStayAtFarmhouse() {
        User customer = new User();
        customer.setId(7L);
        customer.setRole(User.Role.CUSTOMER);
        FarmHouse farmhouse = new FarmHouse();
        farmhouse.setId(12L);
        CreateReviewDTO request = createRequest(12L);

        when(userRepository.findById(7L)).thenReturn(Optional.of(customer));
        when(farmHouseRepository.findById(12L)).thenReturn(Optional.of(farmhouse));
        when(bookingRepository.findByUser(customer)).thenReturn(List.of());

        RuntimeException error = assertThrows(
                RuntimeException.class,
                () -> reviewService.createReview(7L, request));

        assertEquals("A completed booking at this farmhouse is required to submit a review", error.getMessage());
    }

    @Test
    void createReview_acceptsCustomerWithCompletedStayAtFarmhouse() {
        User customer = new User();
        customer.setId(7L);
        customer.setName("Guest");
        customer.setRole(User.Role.CUSTOMER);
        FarmHouse farmhouse = new FarmHouse();
        farmhouse.setId(12L);
        Booking completedStay = new Booking();
        completedStay.setStatus(Booking.BookingStatus.COMPLETED);
        completedStay.setFarmHouse(farmhouse);

        when(userRepository.findById(7L)).thenReturn(Optional.of(customer));
        when(farmHouseRepository.findById(12L)).thenReturn(Optional.of(farmhouse));
        when(bookingRepository.findByUser(customer)).thenReturn(List.of(completedStay));
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ReviewDTO result = reviewService.createReview(7L, createRequest(12L));

        assertEquals(5, result.getRating());
        assertEquals("A wonderful stay", result.getComment());
        assertEquals("Guest", result.getUserName());
        verify(reviewRepository).save(any(Review.class));
    }

    private CreateReviewDTO createRequest(Long farmhouseId) {
        CreateReviewDTO request = new CreateReviewDTO();
        request.setFarmHouseId(farmhouseId);
        request.setRating(5);
        request.setComment("A wonderful stay");
        return request;
    }
}
