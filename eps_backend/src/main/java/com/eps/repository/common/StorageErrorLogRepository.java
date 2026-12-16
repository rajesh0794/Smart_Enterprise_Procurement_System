package com.eps.repository.common;

import com.eps.entity.common.StorageErrorLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StorageErrorLogRepository extends JpaRepository<StorageErrorLog, Long> {
    List<StorageErrorLog> findTop50ByOrderByCreatedAtDesc();
}
