package com.example.demo.service;

import com.example.demo.dto.DiscountDTO;
import com.example.demo.entity.Discount;
import com.example.demo.entity.User;
import com.example.demo.entity.FarmHouse;
import com.example.demo.repository.DiscountRepository;
import com.example.demo.repository.FarmHouseRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class DiscountService {

    @Autowired
    private DiscountRepository discountRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FarmHouseRepository farmHouseRepository;

    // ──────────────────────────────────────────────────────────────────────────
    // PUBLIC — used by homepage
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Returns all currently active discounts (for homepage display, no auth needed).
     */
    public List<DiscountDTO> getAllActiveDiscounts() {
        return discountRepository.findActiveDiscounts(LocalDate.now())
                .stream()
                .filter(this::hasPositiveValue)
                .filter(this::isWithinUsageLimit)
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Returns active, non-expired, usage-available discounts applicable to a specific farmhouse
     * (either assigned directly to that farmhouse or global offers with farmhouse == null).
     */
    public List<DiscountDTO> getDiscountsForFarmhouse(Long farmhouseId) {
        if (farmhouseId != null && !farmHouseRepository.existsById(farmhouseId)) {
            throw new RuntimeException("Farmhouse not found with id: " + farmhouseId);
        }
        return discountRepository.findActiveDiscounts(LocalDate.now())
                .stream()
                .filter(this::hasPositiveValue)
                .filter(this::isWithinUsageLimit)
                .filter(d -> d.getFarmhouse() == null
                        || (farmhouseId != null && d.getFarmhouse().getId().equals(farmhouseId)))
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Validates a discount (by id or coupon code) against a farmhouse and booking subtotal,
     * returning the validated DiscountDTO and calculated discountAmount.
     */
    public java.util.Map<String, Object> validateDiscountForBooking(
            Long farmhouseId, Long discountId, String discountCode, Double bookingAmount) {
        double amount = bookingAmount != null ? bookingAmount : 0.0;
        Discount discount = resolveAndValidateDiscount(farmhouseId, discountId, discountCode, amount);
        double discountAmount = calculateDiscountAmount(discount, amount);

        java.util.Map<String, Object> result = new java.util.HashMap<>();
        result.put("valid", true);
        result.put("discount", convertToDTO(discount));
        result.put("discountAmount", discountAmount);
        result.put("message", "Offer applied successfully");
        return result;
    }

    /**
     * Validates and computes the exact discount amount on the backend for booking creation.
     */
    public double validateAndApplyDiscountForBooking(
            Long farmhouseId, Long discountId, String discountCode, Double bookingAmount) {
        double amount = bookingAmount != null ? bookingAmount : 0.0;
        Discount discount = resolveAndValidateDiscount(farmhouseId, discountId, discountCode, amount);
        double discountAmount = calculateDiscountAmount(discount, amount);
        int currentUsed = discount.getUsedCount() == null ? 0 : discount.getUsedCount();
        discount.setUsedCount(currentUsed + 1);
        discountRepository.save(discount);
        return discountAmount;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // ADMIN — all discounts
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Returns all discounts ordered by creation date (admin view).
     */
    public List<DiscountDTO> getAllDiscounts(Long requesterId) {
        User requester = getAndValidateUser(requesterId);
        if (requester.getRole() != User.Role.ADMIN && requester.getRole() != User.Role.SUPERADMIN) {
            throw new AccessDeniedException("Only admins can view all discounts");
        }
        return discountRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────────────────────────────────
    // OWNER — own discounts
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Returns discounts created by a specific owner.
     */
    public List<DiscountDTO> getDiscountsByOwner(Long ownerId, Long requesterId) {
        User requester = getAndValidateUser(requesterId);
        // Owner can only see own; admin can see any owner's discounts
        if (requester.getRole() == User.Role.CUSTOMER) {
            throw new AccessDeniedException("Customers cannot view discount management");
        }
        if (requester.getRole() == User.Role.OWNER && !requester.getId().equals(ownerId)) {
            throw new AccessDeniedException("Owners can only view their own discounts");
        }
        User owner = getAndValidateUser(ownerId);
        return discountRepository.findByCreatedByOrFarmhouse_Owner(owner, owner)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────────────────────────────────
    // CREATE
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Creates a new discount. Allowed for OWNER, ADMIN, SUPERADMIN.
     */
    public DiscountDTO createDiscount(DiscountDTO dto, Long userId) {
        User creator = getAndValidateUser(userId);
        if (!canManageDiscounts(creator)) {
            throw new AccessDeniedException("Only owners and admins can create discounts");
        }
        validateDiscount(dto);

        Discount discount = new Discount();
        discount.setTitle(dto.getTitle());
        discount.setDescription(dto.getDescription());
        discount.setDiscountCode(normalizeCode(dto.getDiscountCode()));
        discount.setDiscountType(dto.getDiscountType() != null ? dto.getDiscountType() : Discount.DiscountType.PERCENTAGE);
        discount.setFarmhouseType(dto.getFarmhouseType() == null ? Discount.FarmhouseType.ALL : dto.getFarmhouseType());
        discount.setDiscountPercent(dto.getDiscountPercent() != null ? dto.getDiscountPercent() : 0.0);
        discount.setDiscountValue(dto.getDiscountValue());
        discount.setMaxDiscountAmount(dto.getMaxDiscountAmount());
        discount.setMinBookingAmount(dto.getMinBookingAmount());
        discount.setUsageLimit(dto.getUsageLimit());
        discount.setUsedCount(dto.getUsedCount() != null ? dto.getUsedCount() : 0);
        discount.setSpecialOffer(dto.getSpecialOffer());
        discount.setValidFrom(dto.getValidFrom());
        discount.setValidTo(dto.getValidTo());
        discount.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        discount.setCreatedBy(creator);

        if (dto.getFarmhouseId() != null) {
            FarmHouse fh = farmHouseRepository.findById(dto.getFarmhouseId())
                    .orElseThrow(() -> new RuntimeException("Farmhouse not found with id: " + dto.getFarmhouseId()));
            if (creator.getRole() == User.Role.OWNER && !fh.getOwner().getId().equals(creator.getId())) {
                throw new AccessDeniedException("Owners can only create discounts for their own farmhouses");
            }
            discount.setFarmhouse(fh);
        }

        return convertToDTO(discountRepository.save(discount));
    }

    // ──────────────────────────────────────────────────────────────────────────
    // UPDATE
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Updates a discount. Owner can update only their own; Admin can update any.
     */
    public DiscountDTO updateDiscount(Long id, DiscountDTO dto, Long userId) {
        User requester = getAndValidateUser(userId);
        if (!canManageDiscounts(requester)) {
            throw new AccessDeniedException("Only owners and admins can update discounts");
        }

        Optional<Discount> optional = discountRepository.findById(id);
        if (optional.isEmpty()) {
            throw new RuntimeException("Discount not found");
        }
        Discount discount = optional.get();

        if (requester.getRole() == User.Role.OWNER && !canOwnerManageDiscount(discount, requester)) {
            throw new AccessDeniedException("You can only update your own discounts");
        }

        validateDiscount(dto, discount);

        if (dto.getTitle() != null)          discount.setTitle(dto.getTitle());
        if (dto.getDescription() != null)    discount.setDescription(dto.getDescription());
        if (dto.getDiscountCode() != null)   discount.setDiscountCode(normalizeCode(dto.getDiscountCode()));
        if (dto.getDiscountType() != null)   discount.setDiscountType(dto.getDiscountType());
        if (dto.getFarmhouseType() != null)  discount.setFarmhouseType(dto.getFarmhouseType());
        if (dto.getDiscountPercent() != null) discount.setDiscountPercent(dto.getDiscountPercent());
        if (dto.getDiscountValue() != null)  discount.setDiscountValue(dto.getDiscountValue());
        if (dto.getMaxDiscountAmount() != null) discount.setMaxDiscountAmount(dto.getMaxDiscountAmount());
        if (dto.getMinBookingAmount() != null)  discount.setMinBookingAmount(dto.getMinBookingAmount());
        if (dto.getUsageLimit() != null)     discount.setUsageLimit(dto.getUsageLimit());
        if (dto.getSpecialOffer() != null)   discount.setSpecialOffer(dto.getSpecialOffer());
        if (dto.getValidFrom() != null)      discount.setValidFrom(dto.getValidFrom());
        if (dto.getValidTo() != null)        discount.setValidTo(dto.getValidTo());
        if (dto.getIsActive() != null)       discount.setIsActive(dto.getIsActive());

        if (dto.getFarmhouseId() != null) {
            if (dto.getFarmhouseId() == 0L) {
                discount.setFarmhouse(null);
            } else {
                FarmHouse fh = farmHouseRepository.findById(dto.getFarmhouseId())
                        .orElseThrow(() -> new RuntimeException("Farmhouse not found with id: " + dto.getFarmhouseId()));
                if (requester.getRole() == User.Role.OWNER && !fh.getOwner().getId().equals(requester.getId())) {
                    throw new AccessDeniedException("Owners can only create discounts for their own farmhouses");
                }
                discount.setFarmhouse(fh);
            }
        }

        return convertToDTO(discountRepository.save(discount));
    }

    // ──────────────────────────────────────────────────────────────────────────
    // DELETE
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Deletes a discount. Owner can delete only their own; Admin can delete any.
     */
    public void deleteDiscount(Long id, Long userId) {
        User requester = getAndValidateUser(userId);
        if (!canManageDiscounts(requester)) {
            throw new AccessDeniedException("Only owners and admins can delete discounts");
        }

        Optional<Discount> optional = discountRepository.findById(id);
        if (optional.isEmpty()) {
            throw new RuntimeException("Discount not found");
        }
        Discount discount = optional.get();

        if (requester.getRole() == User.Role.OWNER && !canOwnerManageDiscount(discount, requester)) {
            throw new AccessDeniedException("You can only delete your own discounts");
        }

        discountRepository.deleteById(id);
    }

    // ──────────────────────────────────────────────────────────────────────────
    // HELPERS
    // ──────────────────────────────────────────────────────────────────────────

    private User getAndValidateUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
    }

    private boolean canManageDiscounts(User user) {
        return user.getRole() == User.Role.OWNER
                || user.getRole() == User.Role.ADMIN
                || user.getRole() == User.Role.SUPERADMIN;
    }

    private boolean canOwnerManageDiscount(Discount discount, User owner) {
        return discount.getCreatedBy().getId().equals(owner.getId())
                || (discount.getFarmhouse() != null
                && discount.getFarmhouse().getOwner().getId().equals(owner.getId()));
    }

    private void validateDiscount(DiscountDTO dto) {
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw new IllegalArgumentException("Discount title is required");
        }
        Discount.DiscountType type = dto.getDiscountType() != null
                ? dto.getDiscountType()
                : Discount.DiscountType.PERCENTAGE;
        if (type == Discount.DiscountType.FIXED) {
            if (dto.getDiscountValue() == null || dto.getDiscountValue() <= 0) {
                throw new IllegalArgumentException("Fixed discount amount must be greater than 0");
            }
        } else {
            if (dto.getDiscountPercent() == null
                    || dto.getDiscountPercent() < 0
                    || dto.getDiscountPercent() >= 100) {
                throw new IllegalArgumentException("Discount must be between 0 and 99 percent");
            }
        }
        if (dto.getValidFrom() != null && dto.getValidTo() != null
                && dto.getValidFrom().isAfter(dto.getValidTo())) {
            throw new IllegalArgumentException("Valid from date cannot be after valid to date");
        }
    }

    private void validateDiscount(DiscountDTO dto, Discount existing) {
        DiscountDTO candidate = new DiscountDTO();
        candidate.setTitle(dto.getTitle() == null ? existing.getTitle() : dto.getTitle());
        candidate.setDiscountType(dto.getDiscountType() == null ? existing.getDiscountType() : dto.getDiscountType());
        candidate.setDiscountPercent(dto.getDiscountPercent() == null
                ? existing.getDiscountPercent() : dto.getDiscountPercent());
        candidate.setDiscountValue(dto.getDiscountValue() == null
                ? existing.getDiscountValue() : dto.getDiscountValue());
        candidate.setValidFrom(dto.getValidFrom() == null ? existing.getValidFrom() : dto.getValidFrom());
        candidate.setValidTo(dto.getValidTo() == null ? existing.getValidTo() : dto.getValidTo());
        validateDiscount(candidate);
    }

    private String normalizeCode(String code) {
        if (code == null || code.isBlank()) {
            return null;
        }
        return code.trim().toUpperCase();
    }

    private boolean hasPositiveValue(Discount d) {
        if (d.getDiscountType() == Discount.DiscountType.FIXED) {
            return d.getDiscountValue() != null && d.getDiscountValue() > 0;
        }
        return d.getDiscountPercent() != null && d.getDiscountPercent() > 0;
    }

    private boolean isWithinUsageLimit(Discount d) {
        if (d.getUsageLimit() == null || d.getUsageLimit() <= 0) {
            return true;
        }
        int used = d.getUsedCount() == null ? 0 : d.getUsedCount();
        return used < d.getUsageLimit();
    }

    private Discount resolveAndValidateDiscount(Long farmhouseId, Long discountId, String discountCode, double bookingAmount) {
        Discount discount = null;
        if (discountId != null) {
            discount = discountRepository.findById(discountId)
                    .orElseThrow(() -> new IllegalArgumentException("Selected discount offer does not exist"));
        } else if (discountCode != null && !discountCode.isBlank()) {
            discount = discountRepository.findByDiscountCodeIgnoreCase(discountCode.trim())
                    .orElseThrow(() -> new IllegalArgumentException("Invalid or unrecognized coupon code: " + discountCode.trim().toUpperCase()));
        } else {
            throw new IllegalArgumentException("Please provide a discount offer or coupon code");
        }

        if (!Boolean.TRUE.equals(discount.getIsActive())) {
            throw new IllegalArgumentException("This discount offer is currently inactive");
        }

        LocalDate today = LocalDate.now();
        if (discount.getValidFrom() != null && today.isBefore(discount.getValidFrom())) {
            throw new IllegalArgumentException("This offer is not active yet (starts on " + discount.getValidFrom() + ")");
        }
        if (discount.getValidTo() != null && today.isAfter(discount.getValidTo())) {
            throw new IllegalArgumentException("This discount offer has expired on " + discount.getValidTo());
        }

        if (discount.getFarmhouse() != null && (farmhouseId == null || !discount.getFarmhouse().getId().equals(farmhouseId))) {
            throw new IllegalArgumentException("This offer is only valid for " + discount.getFarmhouse().getName());
        }

        if (!isWithinUsageLimit(discount)) {
            throw new IllegalArgumentException("This discount offer has reached its maximum usage limit");
        }

        if (!hasPositiveValue(discount)) {
            throw new IllegalArgumentException("This discount offer has no discount value configured");
        }

        if (discount.getMinBookingAmount() != null && discount.getMinBookingAmount() > 0
                && bookingAmount < discount.getMinBookingAmount()) {
            throw new IllegalArgumentException(
                    "Minimum booking amount of ₹" + Math.round(discount.getMinBookingAmount()) + " is required for this offer");
        }

        return discount;
    }

    private double calculateDiscountAmount(Discount discount, double bookingAmount) {
        if (bookingAmount <= 0) {
            return 0.0;
        }
        double rawDiscount;
        if (discount.getDiscountType() == Discount.DiscountType.FIXED) {
            rawDiscount = discount.getDiscountValue() != null ? discount.getDiscountValue() : 0.0;
        } else {
            double pct = discount.getDiscountPercent() != null ? discount.getDiscountPercent() : 0.0;
            rawDiscount = Math.round((bookingAmount * pct) / 100.0);
            if (discount.getMaxDiscountAmount() != null && discount.getMaxDiscountAmount() > 0) {
                rawDiscount = Math.min(rawDiscount, discount.getMaxDiscountAmount());
            }
        }
        return Math.min(bookingAmount, Math.max(0.0, Math.round(rawDiscount)));
    }

    private DiscountDTO convertToDTO(Discount d) {
        DiscountDTO dto = new DiscountDTO();
        dto.setId(d.getId());
        dto.setTitle(d.getTitle());
        dto.setDescription(d.getDescription());
        dto.setDiscountCode(d.getDiscountCode());
        dto.setDiscountType(d.getDiscountType() != null ? d.getDiscountType() : Discount.DiscountType.PERCENTAGE);
        dto.setFarmhouseType(d.getFarmhouseType());
        if (d.getFarmhouse() != null) {
            dto.setFarmhouseId(d.getFarmhouse().getId());
            dto.setFarmhouseName(d.getFarmhouse().getName());
        }
        dto.setDiscountPercent(d.getDiscountPercent());
        dto.setDiscountValue(d.getDiscountValue());
        dto.setMaxDiscountAmount(d.getMaxDiscountAmount());
        dto.setMinBookingAmount(d.getMinBookingAmount());
        dto.setUsageLimit(d.getUsageLimit());
        dto.setUsedCount(d.getUsedCount());
        dto.setSpecialOffer(d.getSpecialOffer());
        dto.setValidFrom(d.getValidFrom());
        dto.setValidTo(d.getValidTo());
        dto.setIsActive(d.getIsActive());
        dto.setCreatedById(d.getCreatedBy().getId());
        dto.setCreatedByName(d.getCreatedBy().getName());
        dto.setCreatedByRole(d.getCreatedBy().getRole().name());
        return dto;
    }
}
