package com.grandexpress.slot.controller;

import com.grandexpress.slot.dto.SlotDtos.DepositRequest;
import com.grandexpress.slot.dto.SlotDtos.GameStateResponse;
import com.grandexpress.slot.dto.SlotDtos.LateSettlementRequest;
import com.grandexpress.slot.dto.SlotDtos.SpinRequest;
import com.grandexpress.slot.dto.SlotDtos.SpinResponse;
import com.grandexpress.slot.model.SpinRecord;
import com.grandexpress.slot.service.OperationsWalletClient.WalletResult;
import com.grandexpress.slot.service.SlotGameService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/game")
public class GameController {

    private final SlotGameService gameService;

    public GameController(SlotGameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/state")
    public GameStateResponse getState(
            @RequestParam(required = false) String playerId,
            @RequestParam(required = false) String token,
            @RequestParam(required = false, name = "partner_code") String partnerCode,
            @RequestParam(required = false) Long gid,
            @RequestParam(required = false) String username,
            @RequestParam(required = false, name = "user_id") String userId,
            @RequestParam(required = false) String extsess
    ) {
        return gameService.getGameState(playerId, token, partnerCode, gid, username, userId, extsess);
    }

    @PostMapping("/spin")
    public SpinResponse spin(
            @RequestHeader(value = "x-idempotency-key", required = false) String idempotencyKey,
            @RequestBody SpinRequest request
    ) {
        return gameService.spin(request, idempotencyKey);
    }

    @PostMapping("/deposit")
    public GameStateResponse deposit(@RequestBody DepositRequest request) {
        return gameService.demoTopup(request);
    }

    @PostMapping("/late-settlement")
    public WalletResult lateSettlement(@RequestBody LateSettlementRequest request) {
        return gameService.settleLateWin(request);
    }

    @GetMapping("/history")
    public List<SpinRecord> history(@RequestParam(required = false) String playerId,
                                    @RequestParam(defaultValue = "20") int limit) {
        return gameService.getPlayerHistory(playerId, limit);
    }
}
