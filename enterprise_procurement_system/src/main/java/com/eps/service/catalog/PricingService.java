package com.eps.service.catalog;

import java.math.BigDecimal;

/**
 * Computes the quantity-adjusted unit price for a product.
 *
 * Business rule: the more units requested in a single line (cart item /
 * requisition item / PO item), the higher the per-unit price. This models
 * a demand/surge pricing behaviour requested for the cart -> order flow.
 *
 * Tiers (percentage added on top of Product.price):
 *   1-9 units    -> +0%
 *   10-49 units  -> +5%
 *   50-99 units  -> +10%
 *   100+ units   -> +20%
 *
 * Adjust PRICE_TIERS below to change the thresholds/percentages without
 * touching any calling code.
 */
public interface PricingService {

    BigDecimal calculateQuantityAdjustedPrice(BigDecimal basePrice, int quantity);

    BigDecimal calculateSubtotal(BigDecimal unitPrice, int quantity, BigDecimal tax, BigDecimal discount);
}
