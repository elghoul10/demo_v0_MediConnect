import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-dashboard-home',
    standalone: true,
    imports: [CommonModule, RouterModule],
    template: `
    <div class="dashboard-home">
        <!-- PROFESSIONAL VIEW -->
        <ng-container *ngIf="isProfessional">
            <div class="welcome-banner">
                <div class="banner-content">
                    <h1>Tableau de bord Professionnel</h1>
                    <p>Voici un résumé de votre activité et de vos rendez-vous.</p>
                </div>
                <div class="banner-actions">
                    <a routerLink="/dashboard/appointments" class="btn btn-white">Consulter le calendrier</a>
                </div>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon primary">📅</div>
                    </div>
                    <div class="stat-label">RDV Aujourd'hui</div>
                    <div class="stat-value">5</div>
                    <div class="stat-description">3 confirmés</div>
                </div>
                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon success">✅</div>
                    </div>
                    <div class="stat-label">Taux de confirmation</div>
                    <div class="stat-value">92%</div>
                    <div class="stat-description">+4% vs mois dernier</div>
                </div>
                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon warning">⭐</div>
                    </div>
                    <div class="stat-label">Note moyenne</div>
                    <div class="stat-value">4.9</div>
                    <div class="stat-description">Basé sur 124 avis</div>
                </div>
                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon secondary">📈</div>
                    </div>
                    <div class="stat-label">Consultations / mois</div>
                    <div class="stat-value">84</div>
                    <div class="stat-description">En progression</div>
                </div>
            </div>

            <div class="two-column-layout">
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">Prochains rendez-vous</h3>
                        <a routerLink="/dashboard/appointments" class="card-action">Voir tout →</a>
                    </div>
                    <div class="card-body">
                        <div class="appointment-list">
                            <div class="appointment-item">
                                <div class="appointment-date">
                                    <div class="appointment-day">13</div>
                                    <div class="appointment-month">FÉV</div>
                                </div>
                                <div class="appointment-info">
                                    <h4>Jean Dupont</h4>
                                    <p>Consultation de routine</p>
                                    <div class="appointment-time">14:00 - 14:30</div>
                                </div>
                                <div class="appointment-status status-pending">En attente</div>
                            </div>
                            <div class="appointment-item">
                                <div class="appointment-date">
                                    <div class="appointment-day">13</div>
                                    <div class="appointment-month">FÉV</div>
                                </div>
                                <div class="appointment-info">
                                    <h4>Marie Curie</h4>
                                    <p>Suivi post-opératoire</p>
                                    <div class="appointment-time">15:30 - 16:00</div>
                                </div>
                                <div class="appointment-status status-confirmed">Confirmé</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">Activité récente</h3>
                    </div>
                    <div class="card-body">
                        <div class="activity-feed">
                            <div class="activity-item">
                                <div class="activity-icon">🔔</div>
                                <div class="activity-content">
                                    <h5>Nouveau rendez-vous</h5>
                                    <p>Un patient a réservé pour demain à 10h.</p>
                                    <span class="activity-time">Il y a 10 min</span>
                                </div>
                            </div>
                            <div class="activity-item">
                                <div class="activity-icon">⭐</div>
                                <div class="activity-content">
                                    <h5>Nouvel avis</h5>
                                    <p>"Service impeccable et ponctuel." - 5★</p>
                                    <span class="activity-time">Il y a 1 heure</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ng-container>

        <!-- PATIENT VIEW (Default) -->
        <ng-container *ngIf="!isProfessional">
            <!-- Stats Grid -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon primary">
                            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                        </div>
                        <div class="stat-trend up">↗ +12%</div>
                    </div>
                    <div class="stat-label">Rendez-vous à venir</div>
                    <div class="stat-value">3</div>
                    <div class="stat-description">2 cette semaine</div>
                </div>

                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon success">
                            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </div>
                        <div class="stat-trend up">↗ +8%</div>
                    </div>
                    <div class="stat-label">RDV Complétés</div>
                    <div class="stat-value">24</div>
                    <div class="stat-description">Ce mois: 6 rendez-vous</div>
                </div>

                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon warning">
                            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="12" y1="1" x2="12" y2="13"></line>
                                <path d="M16.24 7.76l-2.12 2.12M6.34 17.66l-1.41 1.41M19.07 19.07l-1.41-1.41M1 12h2M21 12h2M6.34 6.34L4.93 4.93M19.07 4.93l-1.41 1.41"></path>
                            </svg>
                        </div>
                        <div class="stat-trend down">↘ -5%</div>
                    </div>
                    <div class="stat-label">Dépenses totales</div>
                    <div class="stat-value">1,240 DT</div>
                    <div class="stat-description">Ce mois: 340 DT</div>
                </div>

                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-icon secondary">
                            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-label">Favoris</div>
                    <div class="stat-value">8</div>
                    <div class="stat-description">Professionnels sauvegardés</div>
                </div>
            </div>

            <!-- Next Appointment Highlight -->
            <div class="next-appointment">
                <div class="appointment-content">
                    <span class="appointment-badge">📅 Prochain Rendez-vous</span>
                    <h2 class="appointment-title">موعدك القادم / Your Next Appointment</h2>
                    
                    <div class="appointment-details">
                        <div class="detail-item">
                            <div class="detail-icon">👤</div>
                            <div class="detail-info">
                                <h5>Professionnel</h5>
                                <p>Dr. Ahmed Ben Salem</p>
                            </div>
                        </div>

                        <div class="detail-item">
                            <div class="detail-icon">🕒</div>
                            <div class="detail-info">
                                <h5>Date & Heure</h5>
                                <p>Demain, 15 Fév - 10:00</p>
                            </div>
                        </div>
                    </div>

                    <div class="appointment-actions">
                        <button class="btn btn-white">Annuler</button>
                        <button class="btn btn-outline">Voir détails</button>
                    </div>
                </div>
            </div>
        </ng-container>
    </div>
  `,
    styles: [`
    .dashboard-home {
        animation: fadeInUp 0.5s ease both;
    }

    @keyframes fadeInUp {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
    }

    .welcome-banner {
        background: linear-gradient(135deg, #FF8066, #FF6B4F);
        color: white;
        padding: 2.5rem;
        border-radius: 24px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 2rem;
        box-shadow: 0 10px 30px rgba(255, 128, 102, 0.2);
    }

    .banner-content h1 { font-size: 2rem; margin-bottom: 0.5rem; }
    .banner-content p { opacity: 0.9; }

    .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 1.5rem;
        margin-bottom: 2rem;
    }

    .stat-card {
        background: white;
        padding: 1.5rem;
        border-radius: 20px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.05);
        border: 1px solid rgba(0,0,0,0.03);
        transition: all 0.3s ease;
    }

    .stat-card:hover { transform: translateY(-5px); box-shadow: 0 10px 25px rgba(0,0,0,0.08); }

    .stat-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
    .stat-icon { font-size: 1.8rem; }
    .stat-label { color: #718096; font-size: 0.9rem; margin-bottom: 0.25rem; }
    .stat-value { font-size: 1.8rem; font-weight: 800; color: #2D3748; }
    .stat-description { color: #A0AEC0; font-size: 0.8rem; margin-top: 0.25rem; }

    .two-column-layout {
        display: grid;
        grid-template-columns: 1.5fr 1fr;
        gap: 2rem;
    }

    .card { background: white; border-radius: 20px; box-shadow: 0 5px 15px rgba(0,0,0,0.05); overflow: hidden; }
    .card-header { padding: 1.5rem; border-bottom: 1px solid #F7FAFC; display: flex; justify-content: space-between; align-items: center; }
    .card-title { font-size: 1.1rem; font-weight: 700; color: #2D3748; }
    .card-action { color: #FF8066; font-weight: 600; font-size: 0.9rem; text-decoration: none; }
    .card-body { padding: 1.5rem; }

    .appointment-item {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1rem;
        background: #F8FAFC;
        border-radius: 12px;
        margin-bottom: 1rem;
    }

    .appointment-date { text-align: center; min-width: 50px; background: white; padding: 0.5rem; border-radius: 10px; }
    .appointment-day { font-size: 1.2rem; font-weight: 800; color: #FF8066; }
    .appointment-month { font-size: 0.7rem; font-weight: 700; color: #A0AEC0; }
    .appointment-info { flex: 1; }
    .appointment-info h4 { font-size: 1rem; margin-bottom: 0.2rem; }
    .appointment-info p { font-size: 0.85rem; color: #718096; }
    .appointment-time { font-size: 0.85rem; font-weight: 700; color: #FF8066; margin-top: 0.25rem; }
    .appointment-status { font-size: 0.75rem; font-weight: 700; padding: 0.4rem 0.8rem; border-radius: 8px; }
    .status-confirmed { background: #F0FDF4; color: #166534; }
    .status-pending { background: #FFFBEB; color: #D97706; }

    .activity-feed { display: flex; flex-direction: column; gap: 1.5rem; }
    .activity-item { display: flex; gap: 1rem; }
    .activity-icon { font-size: 1.2rem; }
    .activity-content h5 { font-size: 0.95rem; margin-bottom: 0.2rem; }
    .activity-content p { font-size: 0.85rem; color: #64748B; }
    .activity-time { font-size: 0.75rem; color: #94A3B8; }

    .next-appointment {
        background: linear-gradient(135deg, #FF8066, #FF6B4F);
        color: white;
        padding: 2rem;
        border-radius: 24px;
        margin-bottom: 2rem;
    }

    .btn {
        padding: 0.8rem 1.5rem;
        border-radius: 12px;
        border: none;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.3s;
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
    }

    .btn-white { background: white; color: #FF8066; }
    .btn-white:hover { transform: translateY(-2px); box-shadow: 0 5px 15px rgba(255,255,255,0.3); }
    .btn-outline { background: transparent; color: white; border: 2px solid white; }
    .btn-outline:hover { background: white; color: #FF8066; }

    @media (max-width: 968px) {
        .two-column-layout { grid-template-columns: 1fr; }
        .welcome-banner { flex-direction: column; gap: 1.5rem; text-align: center; }
    }
  `]
})
export class DashboardHomeComponent implements OnInit {
    isProfessional = false;

    constructor(private authService: AuthService) { }

    ngOnInit() {
        this.isProfessional = this.authService.isUserInRole('ROLE_PROFESSIONAL');
    }
}
