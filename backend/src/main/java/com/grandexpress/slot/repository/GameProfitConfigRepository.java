package com.grandexpress.slot.repository;

import com.grandexpress.slot.model.GameProfitConfig;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface GameProfitConfigRepository extends JpaRepository<GameProfitConfig, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM GameProfitConfig g WHERE g.id = 1")
    Optional<GameProfitConfig> findSingletonForUpdate();
}
