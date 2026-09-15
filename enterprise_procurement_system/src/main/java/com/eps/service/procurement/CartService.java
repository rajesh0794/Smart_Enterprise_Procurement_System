package com.eps.service.procurement;

import com.eps.dto.procurement.CartDto;
import com.eps.dto.procurement.CartItemDto;

public interface CartService {
    CartDto getCartByUser(Long userId);
    CartDto addItemToCart(Long userId, Long productId, Integer quantity);
    CartDto updateCartItem(Long userId, Long productId, Integer quantity);
    CartDto removeItemFromCart(Long userId, Long productId);
    CartDto clearCart(Long userId);
    CartDto getOrCreateCart(Long userId);
}
