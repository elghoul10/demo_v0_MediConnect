package gul.dev.demo.repository;

import gul.dev.demo.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findByParentIsNullOrderByPositionAsc();

    List<Category> findByParentIdOrderByPositionAsc(Long parentId);
}
