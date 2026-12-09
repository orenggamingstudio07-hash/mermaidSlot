package com.grandexpress.slot.repository;

import com.grandexpress.slot.model.PlayerAccount;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PlayerAccountRepository extends JpaRepository<PlayerAccount, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM PlayerAccount p WHERE p.id = :id")
    Optional<PlayerAccount> findByIdForUpdate(@Param("id") String id);

    Optional<PlayerAccount> findByUsername(String username);
}
