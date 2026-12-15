package com.eps.repository.procurement;

import com.eps.entity.procurement.RequisitionComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RequisitionCommentRepository extends JpaRepository<RequisitionComment, Long> {
    List<RequisitionComment> findByRequestIdOrderByCreatedAtAsc(Long requestId);
}
