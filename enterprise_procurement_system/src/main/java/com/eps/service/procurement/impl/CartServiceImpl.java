package com.eps.service.procurement.impl;

import com.eps.dto.procurement.CartDto;
import com.eps.dto.procurement.CartItemDto;
import com.eps.entity.catalog.Product;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.Cart;
import com.eps.entity.procurement.CartItem;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.CartRepository;
import com.eps.repository.procurement.CartItemRepository;
import com.eps.service.procurement.CartService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    @Override
    @Transactional(readOnly = true)
    public CartDto getCartByUser(Long userId) {
        Cart cart = cartRepository.findByUserIdAndStatus(userId, "ACTIVE")
                .orElseThrow(() -> new EntityNotFoundException("Cart not found for user: " + userId));
        return toDto(cart);
    }

    @Override
    public CartDto addItemToCart(Long userId, Long productId, Integer quantity) {
        Cart cart = getOrCreateCartEntity(userId);
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + productId));

        CartItem existingItem = cartItemRepository.findByCartIdAndProductId(cart.getCartId(), productId)
                .orElse(null);

        if (existingItem != null) {
            existingItem.setQuantity(existingItem.getQuantity() + quantity);
            cartItemRepository.save(existingItem);
        } else {
            CartItem newItem = CartItem.builder()
                    .cart(cart)
                    .product(product)
                    .quantity(quantity)
                    .unitPrice(product.getPrice())
                    .build();
            cart.getItems().add(newItem);
            cartItemRepository.save(newItem);
        }

        return toDto(cartRepository.save(cart));
    }

    @Override
    public CartDto updateCartItem(Long userId, Long productId, Integer quantity) {
        Cart cart = getOrCreateCartEntity(userId);
        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getCartId(), productId)
                .orElseThrow(() -> new EntityNotFoundException("Product not in cart"));

        if (quantity > 0) {
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        } else {
            cartItemRepository.delete(item);
            cart.getItems().remove(item);
        }

        return toDto(cartRepository.save(cart));
    }

    @Override
    public CartDto removeItemFromCart(Long userId, Long productId) {
        Cart cart = getOrCreateCartEntity(userId);
        cartItemRepository.deleteByCartIdAndProductId(cart.getCartId(), productId);
        cart.getItems().removeIf(item -> item.getProduct().getProductId().equals(productId));
        return toDto(cartRepository.save(cart));
    }

    @Override
    public CartDto clearCart(Long userId) {
        Cart cart = getOrCreateCartEntity(userId);
        cart.getItems().clear();
        cartItemRepository.deleteAll(cart.getItems());
        return toDto(cartRepository.save(cart));
    }

    @Override
    public CartDto getOrCreateCart(Long userId) {
        return toDto(getOrCreateCartEntity(userId));
    }

    private Cart getOrCreateCartEntity(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + userId));

        return cartRepository.findByUserIdAndStatus(userId, "ACTIVE")
                .orElseGet(() -> {
                    Cart newCart = Cart.builder()
                            .user(user)
                            .status("ACTIVE")
                            .build();
                    return cartRepository.save(newCart);
                });
    }

    private CartDto toDto(Cart cart) {
        if (cart == null) return null;

        List<CartItemDto> items = cart.getItems().stream()
            .map(this::itemToDto)
            .collect(Collectors.toList());
        BigDecimal totalPrice = items.stream()
            .filter(item -> item.getQuantity() != null && item.getUnitPrice() != null)
            .map(item -> item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return CartDto.builder()
                .cartId(cart.getCartId())
                .userId(cart.getUser() != null ? cart.getUser().getUserId() : null)
            .items(items)
            .totalPrice(totalPrice)
                .status(cart.getStatus())
                .createdAt(cart.getCreatedAt())
                .updatedAt(cart.getUpdatedAt())
                .build();
    }

    private CartItemDto itemToDto(CartItem item) {
        return CartItemDto.builder()
                .cartItemId(item.getCartItemId())
                .cartId(item.getCart() != null ? item.getCart().getCartId() : null)
                .productId(item.getProduct() != null ? item.getProduct().getProductId() : null)
                .quantity(item.getQuantity())
                .unitPrice(item.getUnitPrice())
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .build();
    }
}
