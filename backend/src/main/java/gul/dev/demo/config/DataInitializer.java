package gul.dev.demo.config;

import gul.dev.demo.entity.*;
import gul.dev.demo.repository.*;
import java.time.LocalDateTime;
import java.util.Arrays;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

        private final CategoryRepository categoryRepository;
        private final ProfessionalRepository professionalRepository;
        private final PatientRepository patientRepository;
        private final ConsultationRepository consultationRepository;

        @Override
        public void run(String... args) throws Exception {
                if (categoryRepository.count() == 0) {
                        // Create Categories
                        Category medecins = Category.builder()
                                        .name("Médecins")
                                        .arabicName("طبيب")
                                        .icon("👨‍⚕️")
                                        .active(true)
                                        .position(0)
                                        .build();
                        medecins = categoryRepository.save(medecins);

                        createSubCategory(medecins, "Généraliste", "طبيب عام", 0);
                        createSubCategory(medecins, "Dentiste", "طبيب الأسنان", 1);
                        Category cardio = createSubCategory(medecins, "Cardiologue", "طبيب القلب", 2);

                        Category mecaniciens = Category.builder()
                                        .name("Mécaniciens")
                                        .arabicName("ميكانيكي")
                                        .icon("🔧")
                                        .active(true)
                                        .position(1)
                                        .build();
                        mecaniciens = categoryRepository.save(mecaniciens);

                        Category mecGen = createSubCategory(mecaniciens, "Mécanique générale", "ميكانيك عام", 0);

                        Category coiffeurs = Category.builder()
                                        .name("Coiffeurs")
                                        .arabicName("حلاق")
                                        .icon("💇")
                                        .active(true)
                                        .position(2)
                                        .build();
                        coiffeurs = categoryRepository.save(coiffeurs);

                        createSubCategory(coiffeurs, "Coiffure femme", "حلاقة نساء", 0);
                        createSubCategory(coiffeurs, "Barbier", "حلاق رجال", 1);

                        // Create Professionals
                }

                // Create Professionals independent of Category creation if they don't exist
                if (professionalRepository.count() == 0) {
                        Category medecins = categoryRepository.findAll().stream()
                                        .filter(c -> c.getName().equals("Médecins"))
                                        .findFirst()
                                        .orElse(null);

                        Category cardio = categoryRepository.findAll().stream()
                                        .filter(c -> c.getName().equals("Cardiologue"))
                                        .findFirst()
                                        .orElse(null);

                        Category mecaniciens = categoryRepository.findAll().stream()
                                        .filter(c -> c.getName().equals("Mécaniciens"))
                                        .findFirst()
                                        .orElse(null);

                        Category mecGen = categoryRepository.findAll().stream()
                                        .filter(c -> c.getName().equals("Mécanique générale"))
                                        .findFirst()
                                        .orElse(null);

                        if (medecins != null && cardio != null) {
                                Professional p1 = Professional.builder()
                                                .name("Dr. Ahmed Ben Salem")
                                                .title("Cardiologue")
                                                .specialty("طبيب القلب والأوعية الدموية")
                                                .category(medecins)
                                                .subCategory(cardio)
                                                .rating(4.9)
                                                .avis(127)
                                                .experience(15)
                                                .price(80.0)
                                                .city("Tunis")
                                                .online(true)
                                                .initials("AS")
                                                .color("linear-gradient(135deg, #6B7FFF, #4A5FD8)")
                                                .imageUrl("https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=400&fit=crop")
                                                .build();
                                p1 = professionalRepository.save(p1);

                                // Add Dummy Patients for Dr. Ahmed
                                if (patientRepository.count() == 0) {
                                        Patient pat1 = Patient.builder()
                                                        .firstName("Sarah")
                                                        .lastName("Mansouri")
                                                        .email("sarah.mansouri@email.com")
                                                        .phone("+216 92 123 456")
                                                        .gender("Femme")
                                                        .birthDate(java.time.LocalDate.of(1994, 3, 15))
                                                        .status(PatientStatus.CHRONIQUE)
                                                        .riskBadges(java.util.Arrays.asList("🩺 Diabète Type 2",
                                                                        "💊 Allergies médicamenteuses"))
                                                        .photoUrl("https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop")
                                                        .professional(p1)
                                                        .build();
                                        pat1 = patientRepository.save(pat1);

                                        Patient pat2 = Patient.builder()
                                                        .firstName("Marie")
                                                        .lastName("Curie")
                                                        .email("marie.curie@email.com")
                                                        .phone("0687654321")
                                                        .gender("Femme")
                                                        .status(PatientStatus.SUIVI)
                                                        .riskBadges(Arrays.asList("Cholestérol"))
                                                        .professional(p1)
                                                        .photoUrl("https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop")
                                                        .build();
                                        pat2 = patientRepository.save(pat2);

                                        // Add Dummy Consultations
                                        Consultation c1 = Consultation.builder()
                                                        .patient(pat1)
                                                        .professional(p1)
                                                        .date(LocalDateTime.now().minusMonths(4)) // Chronic and long
                                                                                                  // time ago -> Alert!
                                                        .reason("Contrôle de routine")
                                                        .diagnosis("État stable, glycémie légèrement élevée")
                                                        .treatment("Continuer Metformine 500mg")
                                                        .type(ConsultationType.PRESENTIEL)
                                                        .evolution(EvolutionStatus.STABLE)
                                                        .build();
                                        consultationRepository.save(c1);

                                        Consultation c2 = Consultation.builder()
                                                        .patient(pat2)
                                                        .professional(p1)
                                                        .date(LocalDateTime.now().minusWeeks(2))
                                                        .reason("Fatigue passagère")
                                                        .diagnosis("Carence en fer")
                                                        .treatment("Tardyferon 80mg pendant 3 mois")
                                                        .type(ConsultationType.TELECONSULTATION)
                                                        .evolution(EvolutionStatus.AMELIORATION)
                                                        .build();
                                        consultationRepository.save(c2);
                                }
                        }

                        if (mecaniciens != null && mecGen != null) {
                                Professional p2 = Professional.builder()
                                                .name("Mohamed Trabelsi")
                                                .title("Mécanicien Auto")
                                                .specialty("ميكانيكي سيارات محترف")
                                                .category(mecaniciens)
                                                .subCategory(mecGen)
                                                .rating(4.8)
                                                .avis(94)
                                                .experience(12)
                                                .price(50.0)
                                                .city("Sfax")
                                                .online(false)
                                                .initials("MT")
                                                .color("linear-gradient(135deg, #FF8066, #FF6B4F)")
                                                .imageUrl("https://images.unsplash.com/photo-1590611380053-96423ec71002?w=400&h=400&fit=crop")
                                                .build();
                                professionalRepository.save(p2);
                        }
                }
        }

        private Category createSubCategory(Category parent, String name, String arabicName, int pos) {
                Category sub = Category.builder()
                                .name(name)
                                .arabicName(arabicName)
                                .parent(parent)
                                .active(true)
                                .position(pos)
                                .build();
                return categoryRepository.save(sub);
        }
}
