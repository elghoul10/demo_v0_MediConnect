package gul.dev.demo.service;

import gul.dev.demo.entity.*;
import gul.dev.demo.repository.*;
import gul.dev.demo.dto.ConversationDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class MessageService {

    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final AppUserRepository appUserRepository;
    private final ProfessionalRepository professionalRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;

    @Transactional
    public boolean canUserMessage(String senderId, String recipientId) {
        // Find if recipient is a professional
        Optional<Professional> recipientAsPro = professionalRepository.findByUserId(recipientId);
        Optional<Professional> senderAsPro = professionalRepository.findByUserId(senderId);

        // CASE 1: Recipient is a PROFESSIONAL
        if (recipientAsPro.isPresent()) {
            Professional pro = recipientAsPro.get();
            AppUser proUser = getOrCreateAppUser(recipientId);

            // 1. If pro allows ALL patient messages
            if (proUser.isAllowAllPatientMessages()) {
                // Anyone can message (usually patients, but we allow other pros too)
                return true;
            }

            // 2. Check if sender is a linked patient
            if (patientRepository.findByUserIdAndProfessionalId(senderId, pro.getId()).isPresent()) {
                return true;
            }

            // 3. Allow if sender is another professional
            if (senderAsPro.isPresent()) {
                return true;
            }

            return false;
        }

        // CASE 2: Recipient is a PATIENT
        // Find if recipient is a linked patient of the sender (who must be a
        // professional)
        if (senderAsPro.isPresent()) {
            Professional pro = senderAsPro.get();
            if (patientRepository.findByUserIdAndProfessionalId(recipientId, pro.getId()).isPresent()) {
                return true;
            }
        }

        return false;
    }

    @Transactional
    public Message sendMessage(String senderId, String recipientId, String content, MessageType type) {
        if (!canUserMessage(senderId, recipientId)) {
            throw new RuntimeException("Privacy rules prohibit this message");
        }

        Conversation conversation = getOrCreateConversation(senderId, recipientId);

        Message message = Message.builder()
                .conversationId(conversation.getId())
                .senderId(senderId)
                .recipientId(recipientId)
                .content(content)
                .type(type)
                .status(MessageStatus.SENT)
                .createdAt(LocalDateTime.now())
                .build();

        message = messageRepository.save(message);

        // Update conversation
        conversation.setLastMessage(content);
        conversation.setLastMessageAt(message.getCreatedAt());

        if (conversation.getParticipant1Id().equals(recipientId)) {
            conversation.setUnreadCount1(conversation.getUnreadCount1() + 1);
        } else {
            conversation.setUnreadCount2(conversation.getUnreadCount2() + 1);
        }

        conversationRepository.save(conversation);

        return message;
    }

    public List<ConversationDTO> getConversations(String userId) {
        List<Conversation> conversations = conversationRepository.findAllByUserId(userId);
        return conversations.stream()
                .map(c -> convertToDTO(c, userId))
                .toList();
    }

    private ConversationDTO convertToDTO(Conversation c, String userId) {
        boolean isP1 = c.getParticipant1Id().equals(userId);
        String otherId = isP1 ? c.getParticipant2Id() : c.getParticipant1Id();
        int unreadCount = isP1 ? c.getUnreadCount1() : c.getUnreadCount2();

        ConversationDTO.ConversationDTOBuilder builder = ConversationDTO.builder()
                .id(c.getId())
                .otherParticipantId(otherId)
                .lastMessage(c.getLastMessage())
                .lastMessageAt(c.getLastMessageAt())
                .unreadCount(unreadCount);

        // Try to find if other part is a professional
        Optional<Professional> pro = professionalRepository.findByUserId(otherId);
        if (pro.isPresent()) {
            Professional p = pro.get();
            builder.otherParticipantName("Dr. " + p.getName());
            builder.otherParticipantInitials(p.getName().substring(0, 1).toUpperCase());
            builder.otherParticipantType("doctor");
            builder.otherParticipantTag(p.getSpecialty());
        } else {
            // Check if other part is a patient of the current user
            // Or just try to find patient details
            Optional<Patient> patient = patientRepository.findByPatientId(otherId);
            if (patient.isPresent()) {
                Patient p = patient.get();
                builder.otherParticipantName(p.getFirstName() + " " + p.getLastName());
                builder.otherParticipantInitials(p.getFirstName().substring(0, 1).toUpperCase());
                builder.otherParticipantType("patient");
                builder.otherParticipantTag("Patient");
            } else {
                builder.otherParticipantName("Utilisateur " + otherId.substring(0, 5));
                builder.otherParticipantInitials("U");
                builder.otherParticipantType("patient");
            }
        }

        return builder.build();
    }

    public List<Message> getMessages(Long conversationId) {
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
    }

    @Transactional
    public void markAsRead(Long conversationId, String userId) {
        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new RuntimeException("Conversation not found"));

        if (conv.getParticipant1Id().equals(userId)) {
            conv.setUnreadCount1(0);
        } else if (conv.getParticipant2Id().equals(userId)) {
            conv.setUnreadCount2(0);
        }

        conversationRepository.save(conv);

        // Update message status (optional, but good for read receipts)
        // For simplicity, we just mark all messages sent TO this user in this
        // conversation as READ
        // This is usually done in batches or via query
    }

    @Transactional
    public AppUser getOrCreateAppUser(String userId) {
        return appUserRepository.findById(userId)
                .orElseGet(() -> appUserRepository.save(AppUser.builder()
                        .userId(userId)
                        .messagingPrivacy(MessagingPrivacy.PATIENTS_ONLY)
                        .isOnline(false)
                        .build()));
    }

    @Transactional
    public void updatePrivacy(String userId, MessagingPrivacy privacy) {
        AppUser user = getOrCreateAppUser(userId);
        user.setMessagingPrivacy(privacy);
        appUserRepository.save(user);
    }

    @Transactional
    public void updateProfessionalMessagingSettings(String userId, boolean allowAll) {
        AppUser user = getOrCreateAppUser(userId);
        user.setAllowAllPatientMessages(allowAll);
        appUserRepository.save(user);
    }

    @Transactional
    public Conversation getOrCreateConversation(String p1, String p2) {
        return conversationRepository.findBetweenTwoParticipants(p1, p2)
                .orElseGet(() -> conversationRepository.save(Conversation.builder()
                        .participant1Id(p1)
                        .participant2Id(p2)
                        .unreadCount1(0)
                        .unreadCount2(0)
                        .createdAt(LocalDateTime.now())
                        .build()));
    }
}
