package com.eps.security;

import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.ManagerDelegationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;
import java.util.function.Predicate;

@Component
@RequiredArgsConstructor
public class RequisitionAccess {
    private final UserRepository users;
    private final ManagerDelegationRepository delegations;

    public EpsPrincipal actor() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof EpsPrincipal actor)
                || actor.userId() == null || "SUPPLIER".equals(actor.role())) {
            throw new AccessDeniedException("A staff account is required.");
        }
        return actor;
    }

    public void requireOwner(PurchaseRequisition request) {
        if (request == null || request.getRequestedBy() == null
                || !actor().userId().equals(request.getRequestedBy().getUserId())) {
            throw new AccessDeniedException("Only the requester can make this change.");
        }
    }

    public void requireVisible(PurchaseRequisition request) {
        if (request == null || !visible().test(request)) {
            throw new AccessDeniedException("Requisition unavailable.");
        }
    }

    // Resolve delegated departments once per listing, including item and search results.
    public Predicate<PurchaseRequisition> visible() {
        EpsPrincipal actor = actor();
        if (Set.of("ADMIN", "SUPER_ADMIN", "FINANCE", "PROCUREMENT_HEAD", "AUDITOR").contains(actor.role())) {
            return request -> true;
        }
        Set<Long> departments = new HashSet<>();
        if ("MANAGER".equals(actor.role())) {
            users.findById(actor.userId()).ifPresent(manager -> {
                if (manager.getDepartment() != null) departments.add(manager.getDepartment().getDepartmentId());
            });
            for (var delegation : delegations.findByDelegate_UserIdAndActiveTrue(actor.userId())) {
                var manager = delegation.getManager();
                if (manager != null && manager.getDepartment() != null) {
                    departments.add(manager.getDepartment().getDepartmentId());
                }
            }
        }
        return request -> request != null && (
                (request.getRequestedBy() != null && actor.userId().equals(request.getRequestedBy().getUserId()))
                || (request.getDepartment() != null && departments.contains(request.getDepartment().getDepartmentId())));
    }
}
