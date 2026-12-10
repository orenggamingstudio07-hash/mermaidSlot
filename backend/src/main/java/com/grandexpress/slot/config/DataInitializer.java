package com.grandexpress.slot.config;

import com.grandexpress.slot.model.AdminAuditLog;
import com.grandexpress.slot.model.GameProfitConfig;
import com.grandexpress.slot.model.PlayerAccount;
import com.grandexpress.slot.model.ProfitMode;
import com.grandexpress.slot.repository.AdminAuditLogRepository;
import com.grandexpress.slot.repository.GameProfitConfigRepository;
import com.grandexpress.slot.repository.PlayerAccountRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedDefaults(GameProfitConfigRepository configRepo,
                                   PlayerAccountRepository playerRepo,
                                   AdminAuditLogRepository auditRepo,
                                   JdbcTemplate jdbcTemplate) {
        return args -> {
            // Backfill @Version on existing rows created before optimistic locking was added
            jdbcTemplate.update("UPDATE player_accounts SET version = 0 WHERE version IS NULL");
            if (configRepo.findById(1L).isEmpty()) {
                GameProfitConfig config = new GameProfitConfig();
                config.setId(1L);
                config.setGameActive(true);
                config.setTargetProfitMarginPercent(new BigDecimal("15.00"));
                config.setProfitMode(ProfitMode.PROFIT_GUARD);
                config.setHitFrequencyPercent(new BigDecimal("35.00"));
                config.setFeatureTriggerChancePercent(new BigDecimal("6.00"));
                config.setWildMultiplierChancePercent(new BigDecimal("22.00"));
                config.setMaxWinMultiplierCap(new BigDecimal("250.00"));
                config.setGrandJackpotCurrent(new BigDecimal("140000.00"));
                config.setGrandJackpotSeed(new BigDecimal("140000.00"));
                config.setGrandJackpotContributionPercent(new BigDecimal("2.00"));
                config.setGrandJackpotTriggerChancePercent(new BigDecimal("0.050"));
                config.setMinBet(new BigDecimal("10.00"));
                config.setMaxBet(new BigDecimal("5000.00"));
                config.setAllowDemoTopup(true);
                configRepo.save(config);

                auditRepo.save(new AdminAuditLog(
                        "SYSTEM_INIT",
                        "Initialized Mermaid Slot with 15.00% House Profit Margin (85.00% RTP) and ₹140,000.00 Grand Jackpot",
                        "system"
                ));
            }

            if (playerRepo.findById("player-1").isEmpty()) {
                PlayerAccount vip = new PlayerAccount();
                vip.setId("player-1");
                vip.setUsername("vip_express");
                vip.setDisplayName("First Class Guest");
                vip.setBalance(new BigDecimal("25000.00"));
                playerRepo.save(vip);
            }
        };
    }
}
