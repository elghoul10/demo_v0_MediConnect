package gul.dev.demo.dto;

import gul.dev.demo.entity.Appointment;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AppointmentResponse {
    private Appointment appointment;
    private boolean addedToWaitlist;
    private String message;
}
