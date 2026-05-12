import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProfessionalService, Professional } from '../../core/services/professional.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
    selector: 'app-professional-interactions',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="interactions-container">
      <div class="row mb-4">
        <div class="col-12">
          <div class="welcome-card card p-4 border-0 shadow-sm animate-fadeIn">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <h2 class="mb-1">⭐ Avis & Interactions</h2>
                <p class="text-muted mb-0">Gérez vos retours patients et interagissez avec votre communauté.</p>
              </div>
              <div class="rating-badge-large">
                <div class="avg-val">{{ prof?.rating || 0 }}</div>
                <div class="count-val">{{ prof?.avis || 0 }} avis</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="row">
        <!-- Stats Summary -->
        <div class="col-md-4 mb-4">
          <div class="card h-100 border-0 shadow-sm p-4">
            <h5 class="mb-4">Résumé des notes</h5>
            <div class="rating-distribution">
                <div class="dist-item" *ngFor="let s of [5,4,3,2,1]">
                    <span class="star-label">{{ s }} ★</span>
                    <div class="progress-bar-container">
                        <div class="progress-fill" [style.width.%]="getRatingPercentage(s)"></div>
                    </div>
                    <span class="count-label">{{ getRatingCount(s) }}</span>
                </div>
            </div>
          </div>
        </div>

        <!-- Interactions Feed -->
        <div class="col-md-8">
          <div class="card border-0 shadow-sm p-4 h-100">
            <h5 class="mb-4">Flux des interactions</h5>
            
            <div class="interaction-feed" *ngIf="interactions.length > 0">
                <div class="interaction-item card mb-3 border-light-subtle shadow-none bg-light-subtle animate-slideInRight" 
                     *ngFor="let item of interactions">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <div class="d-flex gap-2">
                                <div class="avatar">{{ item.patientName.substring(0, 2).toUpperCase() }}</div>
                                <div>
                                    <h6 class="mb-0">{{ item.patientName }}</h6>
                                    <small class="text-muted">{{ item.createdAt | date:'dd/MM/yyyy HH:mm' }}</small>
                                </div>
                            </div>
                            <div class="actions">
                                <button class="btn btn-sm btn-outline-danger" (click)="deleteInteraction(item.id)">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                        <p class="mt-3 mb-3 interaction-text">{{ item.content }}</p>
                        
                        <!-- Reaction summary -->
                        <div class="reactions-row d-flex gap-2 mb-3">
                            <span class="reaction-tag" *ngFor="let emoji of availableEmojis" 
                                  [class.active]="hasReacted(item, emoji)"
                                  (click)="toggleReaction(item.id, emoji)">
                                {{ emoji }} {{ getReactionCount(item, emoji) }}
                            </span>
                        </div>

                        <!-- Replies -->
                        <div class="replies-section border-top pt-3" *ngIf="item.replies?.length > 0 || replyingToId === item.id">
                            <div class="reply-msg bg-white p-2 border rounded mb-2" *ngFor="let r of item.replies">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <small class="fw-bold">{{ r.authorName }}</small>
                                    <small class="text-muted">{{ r.createdAt | date:'shortTime' }}</small>
                                </div>
                                <p class="mb-0 small">{{ r.content }}</p>
                            </div>

                            <div class="reply-input mt-2" *ngIf="replyingToId === item.id">
                                <textarea class="form-control form-control-sm mb-2" 
                                          [(ngModel)]="replyContent" 
                                          placeholder="Votre réponse professionnelle..."></textarea>
                                <div class="d-flex justify-content-end gap-2">
                                    <button class="btn btn-sm btn-link text-muted" (click)="replyingToId = null">Annuler</button>
                                    <button class="btn btn-sm btn-primary px-3" (click)="submitReply(item.id)">Répondre</button>
                                </div>
                            </div>
                            <button class="btn btn-sm btn-link text-primary p-0 text-decoration-none" 
                                    *ngIf="replyingToId !== item.id"
                                    (click)="replyingToId = item.id">
                                <i class="fas fa-reply me-1"></i> Ajouter une réponse
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="empty-state text-center py-5" *ngIf="interactions.length === 0">
                <div class="empty-icon mb-3">💬</div>
                <h3>Démarrer la conversation</h3>
                <p class="text-muted">Vous n'avez pas encore d'interactions. Les messages de vos patients apparaîtront ici.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
    styles: [`
    .interactions-container { padding: 1.5rem; }
    .welcome-card {
        background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
        color: white;
        border-radius: 20px;
    }
    .welcome-card h2 { font-weight: 800; }
    .welcome-card .text-muted { color: rgba(255,255,255,0.8) !important; }

    .rating-badge-large {
        background: rgba(255,255,255,0.2);
        backdrop-filter: blur(10px);
        padding: 1rem 2rem;
        border-radius: 20px;
        text-align: center;
        border: 1px solid rgba(255,255,255,0.3);
    }
    .avg-val { font-size: 2.5rem; font-weight: 800; }
    .count-val { font-size: 0.9rem; opacity: 0.9; }

    .star-label { min-width: 40px; font-weight: 600; display: inline-block; }
    .progress-bar-container { flex-grow: 1; height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; margin: 0 1rem; }
    .progress-fill { height: 100%; background: #F59E0B; border-radius: 4px; }
    .dist-item { display: flex; align-items: center; margin-bottom: 0.8rem; }
    .count-label { min-width: 30px; text-align: right; color: #64748b; font-size: 0.9rem; }

    .avatar {
        width: 40px; height: 40px; border-radius: 10px;
        background: linear-gradient(45deg, #0EA5E9, #2563EB);
        color: white; display: flex; align-items: center; justify-content: center;
        font-weight: 700;
    }

    .interaction-text { font-size: 0.95rem; line-height: 1.6; color: #475569; }

    .reaction-tag {
        font-size: 0.8rem; padding: 0.2rem 0.6rem; border-radius: 20px;
        background: white; border: 1px solid #e2e8f0; cursor: pointer;
        transition: all 0.2s;
    }
    .reaction-tag:hover { border-color: #0EA5E9; background: #f0f9ff; }
    .reaction-tag.active { background: #e0f2fe; border-color: #0EA5E9; color: #0369a1; }

    .animate-fadeIn { animation: fadeIn 0.6s ease-out; }
    .animate-slideInRight { animation: slideInRight 0.5s ease-out backwards; }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideInRight { from { opacity: 0; transform: translateX(30px); } to { opacity: 1; transform: translateX(0); } }

    .empty-icon { font-size: 4rem; opacity: 0.5; }
  `]
})
export class ProfessionalInteractionsComponent implements OnInit {
    prof: Professional | undefined;
    interactions: any[] = [];
    availableEmojis = ['👍', '❤️', '😊', '💡', '👏'];
    replyingToId: number | null = null;
    replyContent: string = '';
    userProfile: any;

    constructor(
        private profService: ProfessionalService,
        private authService: AuthService
    ) { }

    async ngOnInit() {
        this.userProfile = await this.authService.getUserProfile();
        this.loadData();
    }

    loadData() {
        this.profService.getMyProfile().subscribe(p => {
            this.prof = p;
            if (p.id) {
                this.profService.getInteractions(p.id).subscribe(data => {
                    this.interactions = data;
                });
            }
        });
    }

    toggleReaction(commentId: number, emoji: string) {
        this.profService.reactToComment(commentId, emoji).subscribe(() => {
            this.loadData();
        });
    }

    submitReply(commentId: number) {
        if (!this.replyContent.trim()) return;
        this.profService.postReply(commentId, this.replyContent).subscribe(() => {
            this.replyContent = '';
            this.replyingToId = null;
            this.loadData();
        });
    }

    deleteInteraction(commentId: number) {
        if (confirm('Voulez-vous supprimer cette interaction ?')) {
            this.profService.deleteComment(commentId).subscribe(() => {
                this.interactions = this.interactions.filter(i => i.id !== commentId);
            });
        }
    }

    getRatingPercentage(stars: number): number {
        if (!this.prof || !this.prof.avis) return 0;
        // Mocking distribution for now
        if (stars === 5) return 80;
        if (stars === 4) return 15;
        return 5;
    }

    getRatingCount(stars: number): number {
        if (!this.prof || !this.prof.avis) return 0;
        // Mocking for now
        return Math.floor(this.prof.avis * (this.getRatingPercentage(stars) / 100));
    }

    getReactionCount(item: any, emoji: string): number {
        return item.reactions?.filter((r: any) => r.emojiType === emoji).length || 0;
    }

    hasReacted(item: any, emoji: string): boolean {
        return item.reactions?.some((r: any) => r.userId === this.userProfile?.id && r.emojiType === emoji);
    }
}
