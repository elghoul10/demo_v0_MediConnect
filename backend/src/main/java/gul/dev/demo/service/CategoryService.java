package gul.dev.demo.service;

import gul.dev.demo.entity.Category;
import gul.dev.demo.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<Category> getAllMainCategories() {
        return categoryRepository.findByParentIsNullOrderByPositionAsc();
    }

    public List<Category> getSubCategories(Long parentId) {
        return categoryRepository.findByParentIdOrderByPositionAsc(parentId);
    }

    @Transactional
    public Category saveCategory(Category category) {
        if (category.getPosition() == null) {
            category.setPosition(0);
        }
        return categoryRepository.save(category);
    }

    @Transactional
    public void reorderCategories(List<Long> categoryIds) {
        for (int i = 0; i < categoryIds.size(); i++) {
            Long id = categoryIds.get(i);
            Category cat = categoryRepository.findById(id).orElse(null);
            if (cat != null) {
                cat.setPosition(i);
                categoryRepository.save(cat);
            }
        }
    }

    @Transactional
    public void reorderSubCategories(Long parentId, List<Long> subCategoryIds) {
        reorderCategories(subCategoryIds); // Reuse logic as it's the same
    }

    @Transactional
    public Category createSubCategory(Long parentId, Category subCategory) {
        Category parent = categoryRepository.findById(parentId)
                .orElseThrow(() -> new RuntimeException("Parent category not found"));
        subCategory.setParent(parent);
        if (subCategory.getPosition() == null) {
            subCategory.setPosition(parent.getSubCategories().size());
        }
        return categoryRepository.save(subCategory);
    }

    @Transactional
    public void deleteCategory(Long id) {
        categoryRepository.deleteById(id);
    }

    public Category getCategoryById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));
    }
}
