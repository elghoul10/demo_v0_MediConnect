import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService, UserDTO, ProfessionalRequest } from '../../core/services/user.service';
import { CategoryService, Category } from '../../core/services/category.service';

@Component({
    selector: 'app-user-management',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './user-management.component.html',
    styleUrl: './user-management.component.css'
})
export class UserManagementComponent implements OnInit {
    users: UserDTO[] = [];
    filteredUsers: UserDTO[] = [];
    selectedUsers: Set<string> = new Set();
    currentFilter: 'all' | 'active' | 'blocked' = 'all';
    currentTab: any = 'users';
    pendingRequests: ProfessionalRequest[] = [];
    categories: Category[] = [];
    searchTerm = '';
    activeDropdownId: string | null = null;

    // ... existing pagination ...
    currentPage = 0;
    pageSize = 10;
    totalItems = 0;
    totalPages = 0;
    pages: number[] = [];

    // Stats
    stats = {
        total: 0,
        active: 0,
        blocked: 0,
        pending: 0
    };

    // Modal states
    isUserModalOpen = false;
    isRoleModalOpen = false;
    modalType: 'createUser' | 'editUser' = 'createUser';
    currentUserId: string | null = null;
    photoPreview: string | null = null;

    // Form data
    newUser = {
        username: '',
        email: '',
        firstName: '',
        lastName: '',
        password: '',
        phone: '',
        photo: '',
        enabled: true,
        roles: ['ROLE_USER']
    };

    availableRoles: string[] = [];
    userCurrentRoles: string[] = [];
    selectedRoleToAdd = '';

    constructor(
        private userService: UserService,
        private categoryService: CategoryService
    ) { }

    ngOnInit() {
        this.loadUsers();
        this.loadAvailableRoles();
        this.loadPendingRequests();
        this.loadCategories();
    }

    loadCategories() {
        this.categoryService.getCategories().subscribe({
            next: (data) => this.categories = data,
            error: (err) => console.error('Error loading categories:', err)
        });
    }

    getCategoryName(id: number): string {
        const cat = this.categories.find(c => c.id === id);
        return cat ? cat.name : 'Inconnue';
    }

    loadAvailableRoles() {
        this.userService.getAvailableRoles().subscribe({
            next: (roles) => this.availableRoles = roles.filter(r => !r.startsWith('default-roles-')),
            error: (err) => console.error('Error loading roles:', err)
        });
    }

    loadUsers() {
        const enabled = this.currentFilter === 'all' ? undefined : (this.currentFilter === 'active');
        this.userService.getUsers(this.currentPage, this.pageSize, this.searchTerm, enabled).subscribe({
            next: (data) => {
                this.users = data.users;
                this.filteredUsers = data.users; // No local filtering anymore
                this.totalItems = data.totalItems;
                this.totalPages = data.totalPages;
                this.stats.total = data.activeCount + data.blockedCount; // Use global counts
                this.stats.active = data.activeCount;
                this.stats.blocked = data.blockedCount;
                this.generatePages();
            },
            error: (err) => console.error('Error loading users:', err)
        });
    }

    generatePages() {
        this.pages = [];
        for (let i = 0; i < this.totalPages; i++) {
            this.pages.push(i);
        }
    }

    private searchTimeout: any;
    onSearch(event: any) {
        this.searchTerm = event.target.value.toLowerCase();
        if (this.searchTimeout) clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.currentPage = 0; // Reset to first page on search
            this.loadUsers();
        }, 500);
    }

    setFilter(filter: 'all' | 'active' | 'blocked') {
        this.currentFilter = filter;
        this.currentPage = 0; // Reset to first page on filter change
        this.loadUsers();
    }

    applyFilters() {
        // Redundant with backend filtering but kept for method signature compatibility if called elsewhere
        this.loadUsers();
    }

    toggleSelectAll() {
        if (this.isAllSelected()) {
            this.selectedUsers.clear();
        } else {
            this.filteredUsers.forEach(user => this.selectedUsers.add(user.id));
        }
    }

    isAllSelected(): boolean {
        return this.filteredUsers.length > 0 && this.selectedUsers.size === this.filteredUsers.length;
    }

    toggleUserSelection(userId: string) {
        if (this.selectedUsers.has(userId)) {
            this.selectedUsers.delete(userId);
        } else {
            this.selectedUsers.add(userId);
        }
    }

    toggleActionsMenu(event: Event, userId: string) {
        event.stopPropagation();
        this.activeDropdownId = this.activeDropdownId === userId ? null : userId;
    }

    // User Actions
    viewUser(userId: string) {
        console.log('Viewing user:', userId);
        this.activeDropdownId = null;
    }

    openModal(type: 'createUser' | 'editUser', user: UserDTO | null = null) {
        this.modalType = type;
        this.activeDropdownId = null;

        if (type === 'editUser' && user) {
            this.currentUserId = user.id;
            this.newUser = {
                username: user.username,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                password: '', // Password not editable here
                phone: user.phone || '',
                photo: '', // Not used for edit yet, but satisfies type
                enabled: user.enabled,
                roles: [...user.roles]
            };
        } else {
            this.currentUserId = null;
            this.resetForm();
        }

        this.isUserModalOpen = true;
    }

    closeModal() {
        this.isUserModalOpen = false;
        this.resetForm();
        this.photoPreview = null;
    }

    submitUser() {
        if (!this.newUser.username || !this.newUser.email) {
            alert('Veuillez remplir tous les champs obligatoires.');
            return;
        }

        if (this.modalType === 'createUser') {
            if (!this.newUser.password) {
                alert('Le mot de passe est obligatoire pour un nouvel utilisateur.');
                return;
            }
            this.userService.createUser(this.newUser).subscribe({
                next: () => {
                    this.statusAlert('Utilisateur créé avec succès !');
                    this.loadUsers();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error creating user:', err);
                    alert('Erreur lors de la création de l\'utilisateur.');
                }
            });
        } else if (this.currentUserId) {
            this.userService.updateUser(this.currentUserId, this.newUser).subscribe({
                next: () => {
                    this.statusAlert('Utilisateur mis à jour avec succès !');
                    this.loadUsers();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error updating user:', err);
                    alert('Erreur lors de la mise à jour de l\'utilisateur.');
                }
            });
        }
    }

    private resetForm() {
        this.newUser = {
            username: '',
            email: '',
            firstName: '',
            lastName: '',
            password: '',
            phone: '',
            photo: '',
            enabled: true,
            roles: ['ROLE_USER']
        };
        this.photoPreview = null;
    }

    onFileSelected(event: any) {
        const file = event.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                alert('La taille de l\'image ne doit pas dépasser 2MB.');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e: any) => {
                this.photoPreview = e.target.result;
                this.newUser.photo = e.target.result;
            };
            reader.readAsDataURL(file);
        }
    }

    openRoleModal(user: UserDTO) {
        this.currentUserId = user.id;
        this.userCurrentRoles = [...user.roles];
        this.isRoleModalOpen = true;
        this.activeDropdownId = null;
    }

    closeRoleModal() {
        this.isRoleModalOpen = false;
        this.loadUsers(); // Refresh roles in list
    }

    addRole() {
        if (!this.currentUserId || !this.selectedRoleToAdd) return;

        this.userService.addRoleToUser(this.currentUserId, this.selectedRoleToAdd).subscribe({
            next: () => {
                this.userCurrentRoles.push(this.selectedRoleToAdd);
                this.selectedRoleToAdd = '';
                this.statusAlert('Rôle ajouté avec succès !');
            },
            error: (err) => {
                console.error('Error adding role:', err);
                alert('Erreur lors de l\'ajout du rôle.');
            }
        });
    }

    removeRole(roleName: string) {
        if (!this.currentUserId) return;

        if (confirm(`Voulez-vous vraiment retirer le rôle ${roleName} ?`)) {
            this.userService.removeRoleFromUser(this.currentUserId, roleName).subscribe({
                next: () => {
                    this.userCurrentRoles = this.userCurrentRoles.filter(r => r !== roleName);
                    this.statusAlert('Rôle retiré avec succès !');
                },
                error: (err) => {
                    console.error('Error removing role:', err);
                    alert('Erreur lors du retrait du rôle.');
                }
            });
        }
    }

    blockUser(userId: string) {
        if (confirm(`Bloquer l'utilisateur ${userId}?`)) {
            this.userService.setUserEnabled(userId, false).subscribe({
                next: () => {
                    this.loadUsers();
                    this.statusAlert('Utilisateur bloqué.');
                },
                error: (err) => console.error('Error blocking user:', err)
            });
        }
        this.activeDropdownId = null;
    }

    unblockUser(userId: string) {
        this.userService.setUserEnabled(userId, true).subscribe({
            next: () => {
                this.loadUsers();
                this.statusAlert('Utilisateur débloqué.');
            },
            error: (err) => console.error('Error unblocking user:', err)
        });
        this.activeDropdownId = null;
    }

    deleteUser(userId: string) {
        if (confirm(`Supprimer l'utilisateur ${userId}?`)) {
            this.userService.deleteUser(userId).subscribe({
                next: () => {
                    this.loadUsers();
                    this.statusAlert('Utilisateur supprimé.');
                },
                error: (err) => console.error('Error deleting user:', err)
            });
        }
        this.activeDropdownId = null;
    }

    // Bulk Actions
    bulkBlock() {
        if (confirm('Bloquer les utilisateurs sélectionnés ?')) {
            const requests = Array.from(this.selectedUsers).map(id => this.userService.setUserEnabled(id, false).toPromise());
            Promise.all(requests).then(() => {
                this.selectedUsers.clear();
                this.loadUsers();
                this.statusAlert('Utilisateurs bloqués.');
            });
        }
    }

    bulkDelete() {
        if (confirm('Supprimer les utilisateurs sélectionnés ?')) {
            const requests = Array.from(this.selectedUsers).map(id => this.userService.deleteUser(id).toPromise());
            Promise.all(requests).then(() => {
                this.selectedUsers.clear();
                this.loadUsers();
                this.statusAlert('Utilisateurs supprimés.');
            });
        }
    }

    exportUsers() {
        this.statusAlert('Exportation en cours...');
    }

    changePage(dir: string) {
        if (dir === 'prev' && this.currentPage > 0) {
            this.currentPage--;
            this.loadUsers();
        } else if (dir === 'next' && this.currentPage < this.totalPages - 1) {
            this.currentPage++;
            this.loadUsers();
        }
    }

    goToPage(page: number) {
        this.currentPage = page;
        this.loadUsers();
    }

    passwordStrength: 'weak' | 'medium' | 'strong' = 'weak';

    onPasswordInput(event: any) {
        const pass = event.target.value;
        if (pass.length > 10 && /[A-Z]/.test(pass) && /[0-9]/.test(pass)) {
            this.passwordStrength = 'strong';
        } else if (pass.length > 6) {
            this.passwordStrength = 'medium';
        } else {
            this.passwordStrength = 'weak';
        }
    }

    private statusAlert(msg: string) {
        alert(msg);
    }

    loadPendingRequests() {
        console.log('Fetching pending requests...');
        this.userService.getPendingSignupRequests().subscribe({
            next: (data) => {
                console.log('Pending requests received:', data);
                this.pendingRequests = data;
                this.stats.pending = data.length;
            },
            error: (err) => {
                console.error('Error loading requests:', err);
            }
        });
    }

    approveRequest(requestId: number) {
        if (confirm('Voulez-vous vraiment approuver ce professionnel ? Son compte sera créé et activé immédiatement.')) {
            this.userService.approveSignupRequest(requestId).subscribe({
                next: () => {
                    this.statusAlert('Professionnel approuvé et compte créé avec succès !');
                    this.loadPendingRequests();
                    this.loadUsers(); // Refresh user list to see new pro
                },
                error: (err) => {
                    console.error('Error approving request:', err);
                    alert('Erreur lors de l\'approbation.');
                }
            });
        }
    }

    rejectRequest(requestId: number) {
        if (confirm('Voulez-vous vraiment rejeter cette demande ?')) {
            this.userService.rejectSignupRequest(requestId).subscribe({
                next: () => {
                    this.statusAlert('Demande rejetée.');
                    this.loadPendingRequests();
                },
                error: (err) => {
                    console.error('Error rejecting request:', err);
                    alert('Erreur lors du rejet.');
                }
            });
        }
    }

    setTab(tab: 'users' | 'requests') {
        console.log('Switching to tab:', tab);
        this.currentTab = tab;
        if (tab === 'requests') {
            this.loadPendingRequests();
        } else {
            this.loadUsers();
        }
    }

    getInitials(user: any): string {
        if (!user) return 'U';
        const first = user.firstName || '';
        const last = user.lastName || '';
        if (first && last) {
            return (first.charAt(0) + last.charAt(0)).toUpperCase();
        }
        return (first || last || user.username || 'U').substring(0, 2).toUpperCase();
    }
}
