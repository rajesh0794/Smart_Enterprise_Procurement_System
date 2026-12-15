package com.eps.service.catalog.impl;

import com.eps.service.catalog.PricingService;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.TreeMap;

@Service
public class PricingServiceImpl implements PricingService {

    // quantity threshold (inclusive, lower bound) -> extra percentage (e.g. 0.05 = +5%)
    private static final TreeMap<Integer, BigDecimal> PRICE_TIERS = new TreeMap<>();
    static {
        PRICE_TIERS.put(1, BigDecimal.ZERO);                 // 1-9   units -> base price
        PRICE_TIERS.put(10, new BigDecimal("0.05"));         // 10-49 units -> +5%
        PRICE_TIERS.put(50, new BigDecimal("0.10"));         // 50-99 units -> +10%
        PRICE_TIERS.put(100, new BigDecimal("0.20"));        // 100+  units -> +20%
    }

    @Override
    public BigDecimal calculateQuantityAdjustedPrice(BigDecimal basePrice, int quantity) {
        if (basePrice == null) {
            throw new IllegalArgumentException("basePrice must not be null");
        }
        if (quantity <= 0) {
            throw new IllegalArgumentException("quantity must be greater than 0");
        }

        BigDecimal surchargeRate = PRICE_TIERS.floorEntry(quantity).getValue();
        BigDecimal multiplier = BigDecimal.ONE.add(surchargeRate);

        return basePrice.multiply(multiplier).setScale(2, RoundingMode.HALF_UP);
    }

    @Override
    public BigDecimal calculateSubtotal(BigDecimal unitPrice, int quantity, BigDecimal tax, BigDecimal discount) {
        BigDecimal safeTax = tax == null ? BigDecimal.ZERO : tax;
        BigDecimal safeDiscount = discount == null ? BigDecimal.ZERO : discount;

        BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
        return lineTotal.add(safeTax).subtract(safeDiscount).setScale(2, RoundingMode.HALF_UP);
    }
}
