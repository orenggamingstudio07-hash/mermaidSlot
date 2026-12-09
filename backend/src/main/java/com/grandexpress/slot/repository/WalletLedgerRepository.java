package com.grandexpress.slot.repository;

import com.grandexpress.slot.model.WalletLedger;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WalletLedgerRepository extends JpaRepository<WalletLedger, Long> {
    List<WalletLedger> findByRoundIdOrderByIdAsc(String roundId);
    List<WalletLedger> findByPlayerIdOrderByCreatedAtDesc(String playerId);
}
