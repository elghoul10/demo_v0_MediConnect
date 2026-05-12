package gul.dev.demo.service;

import gul.dev.demo.entity.Professional;
import gul.dev.demo.entity.ProfessionalBlockage;
import gul.dev.demo.repository.ProfessionalBlockageRepository;
import gul.dev.demo.repository.ProfessionalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfessionalBlockageService {

    private final ProfessionalBlockageRepository blockageRepository;
    private final ProfessionalRepository professionalRepository;

    public List<ProfessionalBlockage> getBlockages(Long professionalId) {
        return blockageRepository.findByProfessionalId(professionalId);
    }

    public List<ProfessionalBlockage> getBlockagesByDateRange(Long professionalId, LocalDate startDate,
            LocalDate endDate) {
        return blockageRepository.findByProfessionalIdAndStartDateBetween(professionalId, startDate, endDate);
    }

    @Transactional
    public ProfessionalBlockage createBlockage(String userId, ProfessionalBlockage blockageData) {
        Professional professional = professionalRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Professional not found"));

        blockageData.setProfessional(professional);

        // Basic validation
        if (blockageData.getStartDate() == null || blockageData.getEndDate() == null) {
            throw new RuntimeException("Start date and end date are required");
        }
        if (blockageData.getEndDate().isBefore(blockageData.getStartDate())) {
            throw new RuntimeException("End date cannot be before start date");
        }

        return blockageRepository.save(blockageData);
    }

    @Transactional
    public void deleteBlockage(Long blockageId, String userId) {
        ProfessionalBlockage blockage = blockageRepository.findById(blockageId)
                .orElseThrow(() -> new RuntimeException("Blockage not found"));

        if (!blockage.getProfessional().getUserId().equals(userId)) {
            throw new RuntimeException("Unauthorized to delete this blockage");
        }

        blockageRepository.delete(blockage);
    }
}
