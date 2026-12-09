package com.grandexpress.slot.repository;

import com.grandexpress.slot.model.SpinRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SpinRecordRepository extends JpaRepository<SpinRecord, Long> {

    List<SpinRecord> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<SpinRecord> findByPlayerIdOrderByCreatedAtDesc(String playerId, Pageable pageable);

    @Query("""
        SELECT s FROM SpinRecord s
        WHERE (:mode = 'ALL'
            OR (:mode = 'WINS' AND s.totalPayout > 0)
            OR (:mode = 'FREE' AND s.freeSpin = true)
            OR (:mode = 'FEATURE' AND s.triggeredFeature = true))
          AND (:search IS NULL OR :search = ''
            OR LOWER(COALESCE(s.betId, '')) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(COALESCE(s.sessionId, '')) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(COALESCE(s.playerUsername, '')) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(COALESCE(s.playerId, '')) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY s.createdAt DESC
    """)
    Page<SpinRecord> searchPaged(
            @Param("mode") String mode,
            @Param("search") String search,
            Pageable pageable
    );
}
