package com.grandexpress.slot.repository;

import com.grandexpress.slot.model.SpinRecord;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SpinRecordRepository extends JpaRepository<SpinRecord, Long> {

    List<SpinRecord> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<SpinRecord> findByPlayerIdOrderByCreatedAtDesc(String playerId, Pageable pageable);
}
