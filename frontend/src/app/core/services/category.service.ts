import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SubCategory {
    id: number;
    name: string;
    arabicName: string;
    professionalsCount: number;
    active: boolean;
}

export interface Category {
    id: number;
    name: string;
    arabicName: string;
    icon: string;
    active: boolean;
    professionalsCount: number;
    subCategories: SubCategory[];
}

@Injectable({
    providedIn: 'root'
})
export class CategoryService {
    private apiUrl = `${environment.apiUrl}/admin/categories`;

    constructor(private http: HttpClient) { }

    getCategories(): Observable<Category[]> {
        return this.http.get<Category[]>(this.apiUrl);
    }

    createCategory(category: Partial<Category>): Observable<Category> {
        return this.http.post<Category>(this.apiUrl, category);
    }

    createSubCategory(parentId: number, subCategory: Partial<SubCategory>): Observable<SubCategory> {
        return this.http.post<SubCategory>(`${this.apiUrl}/${parentId}/subcategories`, subCategory);
    }

    updateCategory(id: number, category: Partial<Category>): Observable<Category> {
        return this.http.put<Category>(`${this.apiUrl}/${id}`, category);
    }

    deleteCategory(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    reorderCategories(ids: number[]): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/reorder`, ids);
    }

    reorderSubCategories(parentId: number, ids: number[]): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${parentId}/subcategories/reorder`, ids);
    }
}
