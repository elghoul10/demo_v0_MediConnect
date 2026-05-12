import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { HomeComponent } from './components/home/home.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { LoginComponent } from './components/login/login.component';
import { SignUpComponent } from './components/signup/signup.component';
import { ProfessionalsComponent } from './components/professionals/professionals.component';
import { ProfessionalDetailComponent } from './components/professional-detail/professional-detail.component';

import { DashboardHomeComponent } from './components/dashboard-home/dashboard-home.component';
import { AppointmentsComponent } from './components/appointments/appointments.component';
import { HistoryComponent } from './components/history/history.component';
import { FavoritesComponent } from './components/favorites/favorites.component';
import { NotificationsComponent } from './components/notifications/notifications.component';
import { UserManagementComponent } from './components/user-management/user-management.component';

export const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'login', component: LoginComponent },
    { path: 'signup', component: SignUpComponent },
    { path: 'professionals', component: ProfessionalsComponent },
    { path: 'professionals/:id', component: ProfessionalDetailComponent },
    {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [AuthGuard],
        children: [
            { path: '', component: DashboardHomeComponent },
            { path: 'appointments', component: AppointmentsComponent },
            { path: 'historique', component: HistoryComponent },
            { path: 'favoris', component: FavoritesComponent },
            { path: 'notifications', component: NotificationsComponent },
            { path: 'messagerie', loadComponent: () => import('./components/messaging/messaging.component').then(m => m.MessagingComponent) },
            { path: 'utilisateurs', component: UserManagementComponent, data: { roles: ['ROLE_ADMIN'] } },
            {
                path: 'interactions',
                loadComponent: () => import('./components/professional-interactions/professional-interactions.component').then(m => m.ProfessionalInteractionsComponent),
                data: { roles: ['ROLE_PROFESSIONAL'] }
            },
            {
                path: 'mes-patients',
                loadComponent: () => import('./components/patients/patient-list/patient-list.component').then(m => m.PatientListComponent),
                data: { roles: ['ROLE_PROFESSIONAL'] }
            },
            {
                path: 'mes-patients/:id',
                loadComponent: () => import('./components/patients/patient-dossier/patient-dossier.component').then(m => m.PatientDossierComponent),
                data: { roles: ['ROLE_PROFESSIONAL'] }
            },
            {
                path: 'categories',
                loadComponent: () => import('./components/category-management/category-management.component').then(m => m.CategoryManagementComponent),
                data: { roles: ['ROLE_ADMIN'] }
            },
            {
                path: 'lieux',
                loadComponent: () => import('./components/location-management/location-management.component').then(m => m.LocationManagementComponent),
                data: { roles: ['ROLE_ADMIN'] }
            },
            {
                path: 'profile',
                loadComponent: () => import('./components/profile-management/profile-management.component').then(m => m.ProfileManagementComponent),
                data: { roles: ['ROLE_PROFESSIONAL'] }
            }
        ]
    }
];
