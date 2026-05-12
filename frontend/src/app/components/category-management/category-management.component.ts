import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService, Category, SubCategory } from '../../core/services/category.service';

@Component({
    selector: 'app-category-management',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './category-management.component.html',
    styleUrl: './category-management.component.css'
})
export class CategoryManagementComponent {
    categories: Category[] = [];
    iconOptions: string[] = ['👨‍⚕️', '🔧', '💇', '🔨', '⚡', '👔', '🏠', '🚗', '💻', '📚', '🎨', '🍳'];
    selectedIcon: string = '👨‍⚕️';

    isModalOpen = false;
    modalType: 'category' | 'subcategory' = 'category';
    modalTitle = 'Nouvelle Catégorie';
    selectedParentId: number | null = null;

    itemForm = {
        name: '',
        arabicName: '',
        icon: '👨‍⚕️',
        active: true
    };

    constructor(private categoryService: CategoryService) {
        this.loadCategories();
    }

    loadCategories() {
        this.categoryService.getCategories().subscribe({
            next: (data) => this.categories = data,
            error: (err) => console.error('Error loading categories:', err)
        });
    }

    openModal(type: 'category' | 'subcategory', parentId: number | null = null) {
        this.resetForm();
        this.modalType = type;
        this.selectedParentId = parentId;
        this.modalTitle = type === 'category' ? 'Nouvelle Catégorie Principale' : 'Nouvelle Sous-Catégorie';
        this.isModalOpen = true;
    }

    closeModal() {
        this.isModalOpen = false;
        this.resetForm();
    }

    resetForm() {
        this.itemForm = {
            name: '',
            arabicName: '',
            icon: '👨‍⚕️',
            active: true
        };
        this.selectedIcon = '👨‍⚕️';
    }

    selectIcon(icon: string) {
        this.selectedIcon = icon;
        this.itemForm.icon = icon;
    }

    editSubcategory(sub: SubCategory) {
        this.modalType = 'subcategory';
        this.selectedParentId = null; // We'd need to find the parent if we want to change it
        this.modalTitle = 'Modifier la Sous-Catégorie';
        this.itemForm = {
            name: sub.name,
            arabicName: sub.arabicName,
            icon: '📁',
            active: sub.active
        };
        this.isModalOpen = true;
    }

    deleteCategory(id: number) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) {
            this.categoryService.deleteCategory(id).subscribe(() => {
                this.loadCategories();
            });
        }
    }

    deleteSubcategory(id: number) {
        this.deleteCategory(id);
    }

    submitForm() {
        if (this.modalType === 'category') {
            this.categoryService.createCategory(this.itemForm).subscribe(() => {
                this.loadCategories();
                this.closeModal();
            });
        } else if (this.selectedParentId) {
            this.categoryService.createSubCategory(this.selectedParentId, this.itemForm).subscribe(() => {
                this.loadCategories();
                this.closeModal();
            });
        }
    }

    // Drag and Drop Logic
    draggedItem: SubCategory | null = null;
    draggedFromCategory: Category | null = null;

    onDragStart(event: DragEvent, category: Category, sub: SubCategory) {
        this.draggedItem = sub;
        this.draggedFromCategory = category;
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
        }
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move';
        }
    }

    onDrop(event: DragEvent, targetCategory: Category, targetSub: SubCategory) {
        event.preventDefault();
        if (!this.draggedItem || !this.draggedFromCategory || this.draggedFromCategory !== targetCategory) return;

        const subCategories = targetCategory.subCategories;
        const fromIndex = subCategories.indexOf(this.draggedItem);
        const toIndex = subCategories.indexOf(targetSub);

        if (fromIndex !== -1 && toIndex !== -1) {
            subCategories.splice(fromIndex, 1);
            subCategories.splice(toIndex, 0, this.draggedItem);

            // Persist the new order in the backend
            const ids = subCategories.map(s => s.id);
            this.categoryService.reorderSubCategories(targetCategory.id, ids).subscribe({
                next: () => console.log('Order updated successfully'),
                error: (err) => console.error('Error updating order:', err)
            });
        }

        this.draggedItem = null;
        this.draggedFromCategory = null;
    }
}
