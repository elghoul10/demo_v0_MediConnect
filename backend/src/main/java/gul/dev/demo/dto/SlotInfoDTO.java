package gul.dev.demo.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalTime;

@Data
@Builder
public class SlotInfoDTO {
    private LocalTime startTime;
    private LocalTime endTime;
    private boolean isBusy;
    private int waitlistCount;
    private String status; // PENDING, CONFIRMED, BLOCKED
}
