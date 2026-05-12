package gul.dev.demo.controller;

import gul.dev.demo.entity.Category;
import gul.dev.demo.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/categories")
@RequiredArgsConstructor
@Tag(name = "Category Management", description = "Endpoints for managing service categories")
public class CategoryController {

    private final CategoryService categoryService;

    @GetMapping
    @Operation(summary = "Get all main categories with their subcategories")
    public ResponseEntity<List<Category>> getAllCategories() {
        return ResponseEntity.ok(categoryService.getAllMainCategories());
    }

    @PostMapping
    @Operation(summary = "Create a new main category")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Category> createCategory(@RequestBody Category category) {
        return ResponseEntity.ok(categoryService.saveCategory(category));
    }

    @PostMapping("/{parentId}/subcategories")
    @Operation(summary = "Create a subcategory")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Category> createSubCategory(@PathVariable Long parentId, @RequestBody Category subCategory) {
        return ResponseEntity.ok(categoryService.createSubCategory(parentId, subCategory));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a category")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Category> updateCategory(@PathVariable Long id, @RequestBody Category category) {
        Category existing = categoryService.getCategoryById(id);
        existing.setName(category.getName());
        existing.setArabicName(category.getArabicName());
        existing.setIcon(category.getIcon());
        existing.setActive(category.isActive());
        return ResponseEntity.ok(categoryService.saveCategory(existing));
    }

    @PutMapping("/reorder")
    @Operation(summary = "Update categories order")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Void> reorderCategories(@RequestBody List<Long> categoryIds) {
        categoryService.reorderCategories(categoryIds);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{parentId}/subcategories/reorder")
    @Operation(summary = "Update subcategories order")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Void> reorderSubCategories(@PathVariable Long parentId,
            @RequestBody List<Long> subCategoryIds) {
        categoryService.reorderSubCategories(parentId, subCategoryIds);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a category")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {
        categoryService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }
}
