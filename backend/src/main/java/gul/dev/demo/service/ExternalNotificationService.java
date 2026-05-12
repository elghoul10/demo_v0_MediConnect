package gul.dev.demo.service;

import org.springframework.stereotype.Service;

@Service
public class ExternalNotificationService {

    private final EmailService emailService;

    public ExternalNotificationService(EmailService emailService) {
        this.emailService = emailService;
    }

    public void sendApprovalNotification(String firstName, String email, String phone, String tempPassword) {
        // 1. Email Notification
        String emailSubject = "Bienvenue sur MediConnect – Votre compte est prêt !";
        String emailBody = String.format(
                "Bonjour Dr. %s,\n\n" +
                        "Votre demande d'inscription a été approuvée par l'administration.\n" +
                        "Vous pouvez désormais vous connecter à votre espace professionnel.\n\n" +
                        "Voici vos identifiants temporaires :\n" +
                        "- Email : %s\n" +
                        "- Mot de passe : %s\n\n" +
                        "Nous vous recommandons de changer votre mot de passe dès votre première connexion.\n\n" +
                        "L'équipe MediConnect.",
                firstName, email, tempPassword);
        emailService.sendSimpleEmail(email, emailSubject, emailBody);

        // 2. WhatsApp Notification (Placeholder for Twilio/Specific API)
        sendWhatsAppMessage(phone, "Bonjour Dr. " + firstName
                + ", votre compte MediConnect est actif ! Vérifiez votre email pour vos identifiants.");
    }

    private void sendWhatsAppMessage(String phone, String message) {
        // TODO: Implémentation Twilio ou autre API spécifique
        // Exemple (Twilio) :
        // Message.creator(new PhoneNumber("whatsapp:" + phone), new
        // PhoneNumber("whatsapp:+14155238886"), message).create();

        System.out.println("[WHATSAPP SIMULATION] Vers " + phone + " : " + message);
    }
}
