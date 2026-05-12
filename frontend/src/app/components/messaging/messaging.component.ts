import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessagingService } from '../../core/services/messaging.service';
import { WebSocketService } from '../../core/services/websocket.service';
import { KeycloakService } from 'keycloak-angular';
import { Subscription } from 'rxjs';
import { ProfessionalService } from '../../core/services/professional.service';

@Component({
    selector: 'app-messaging',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './messaging.component.html',
    styleUrls: ['./messaging.component.css']
})
export class MessagingComponent implements OnInit, OnDestroy {
    @ViewChild('messagesArea') messagesArea!: ElementRef;

    conversations: any[] = [];
    selectedConversation: any = null;
    messages: any[] = [];
    newMessageText: string = '';
    searchQuery: string = '';
    activeFilter: string = 'all';
    showPrivacyModal: boolean = false;
    currentPrivacySetting: string = 'PATIENTS_ONLY';
    currentUserId: string = '';
    otherTyping: boolean = false;

    private subscriptions: Subscription = new Subscription();

    constructor(
        private messagingService: MessagingService,
        private wsService: WebSocketService,
        private keycloak: KeycloakService
    ) { }

    async ngOnInit() {
        try {
            // Use subject instead of loadUserProfile to avoid CORS issues with Keycloak account endpoint
            this.currentUserId = this.keycloak.getKeycloakInstance().subject || '';
            console.log('Current User ID:', this.currentUserId);

            this.loadConversations();
            this.wsService.connect();
            this.setupSubscriptions();
        } catch (error) {
            console.error('Error in ngOnInit:', error);
        }
    }

    ngOnDestroy() {
        this.subscriptions.unsubscribe();
        this.wsService.disconnect();
    }

    loadConversations() {
        this.messagingService.getConversations().subscribe((convs: any[]) => {
            this.conversations = convs.map((c: any) => this.formatConversation(c));
        });
    }

    private formatConversation(c: any) {
        return {
            id: c.id,
            otherId: c.otherParticipantId,
            name: c.otherParticipantName,
            initials: c.otherParticipantInitials,
            lastMessage: c.lastMessage || 'Aucun message',
            time: c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            unread: c.unreadCount,
            status: 'online',
            type: c.otherParticipantType,
            tag: c.otherParticipantTag
        };
    }

    setupSubscriptions() {
        this.subscriptions.add(
            this.wsService.watchMessages().subscribe((msg: any) => {
                this.handleIncomingMessage(msg);
            })
        );

        this.subscriptions.add(
            this.wsService.watchSentMessages().subscribe((msg: any) => {
                this.handleIncomingMessage(msg);
            })
        );

        this.subscriptions.add(
            this.wsService.watchTyping().subscribe((data: any) => {
                if (this.selectedConversation && data.senderId === this.selectedConversation.otherId) {
                    this.otherTyping = true;
                    setTimeout(() => this.otherTyping = false, 3000);
                }
            })
        );
    }

    selectConversation(conv: any) {
        this.selectedConversation = conv;
        this.messagingService.getMessages(conv.id).subscribe((msgs: any[]) => {
            this.messages = msgs;
            setTimeout(() => this.scrollToBottom(), 100);
        });
        this.messagingService.markAsRead(conv.id).subscribe(() => {
            conv.unread = 0;
        });
    }

    sendMessage() {
        if (!this.newMessageText.trim() || !this.selectedConversation) return;

        const content = this.newMessageText;
        this.newMessageText = '';

        // Optimistic UI update
        const tempId = Date.now();
        const optimisticMsg = {
            id: tempId,
            conversationId: this.selectedConversation.id,
            senderId: this.currentUserId,
            content: content,
            createdAt: new Date().toISOString(),
            status: 'SENDING'
        };
        this.messages.push(optimisticMsg);
        this.scrollToBottom();

        this.wsService.sendMessage(this.selectedConversation.otherId, content);
    }

    private handleIncomingMessage(msg: any) {
        if (this.selectedConversation && msg.conversationId === this.selectedConversation.id) {
            const index = this.messages.findIndex(m => m.status === 'SENDING' && m.content === msg.content);
            if (index !== -1) {
                this.messages[index] = msg;
            } else {
                if (!this.messages.find(m => m.id === msg.id)) {
                    this.messages.push(msg);
                }
            }
            this.scrollToBottom();

            if (msg.senderId !== this.currentUserId) {
                this.messagingService.markAsRead(msg.conversationId).subscribe();
            }
        }
        this.loadConversations();
    }

    onTyping() {
        if (this.selectedConversation) {
            this.wsService.sendTyping(this.selectedConversation.otherId);
        }
    }

    filterConversations(filter: string) {
        this.activeFilter = filter;
    }

    filteredConversations() {
        return this.conversations.filter(c => {
            const matchesSearch = c.name.toLowerCase().includes(this.searchQuery.toLowerCase());
            const matchesFilter = this.activeFilter === 'all' ||
                (this.activeFilter === 'patients' && c.type === 'patient') ||
                (this.activeFilter === 'doctors' && c.type === 'doctor');
            return matchesSearch && matchesFilter;
        });
    }

    openPrivacySettings() {
        this.showPrivacyModal = true;
    }

    closePrivacySettings() {
        this.showPrivacyModal = false;
    }

    savePrivacySettings() {
        this.messagingService.updatePrivacy(this.currentPrivacySetting).subscribe(() => {
            this.closePrivacySettings();
            alert('✅ Paramètres sauvegardés');
        });
    }

    private scrollToBottom() {
        if (this.messagesArea) {
            this.messagesArea.nativeElement.scrollTop = this.messagesArea.nativeElement.scrollHeight;
        }
    }
}
