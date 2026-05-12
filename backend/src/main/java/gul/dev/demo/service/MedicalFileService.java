package gul.dev.demo.service;

import gul.dev.demo.entity.MedicalFile;
import gul.dev.demo.repository.MedicalFileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MedicalFileService {

    private final MedicalFileRepository medicalFileRepository;

    public List<MedicalFile> getFilesByPatient(Long patientId) {
        return medicalFileRepository.findByPatientIdOrderByUploadDateDesc(patientId);
    }

    public List<MedicalFile> getFilesByProfessionalAndPatient(Long professionalId, Long patientId) {
        return medicalFileRepository.findByProfessionalIdAndPatientIdOrderByUploadDateDesc(professionalId, patientId);
    }

    @Transactional
    public MedicalFile saveFile(MedicalFile file) {
        return medicalFileRepository.save(file);
    }

    public void deleteFile(Long id) {
        medicalFileRepository.deleteById(id);
    }
}
