package gul.dev.demo.repository;

import gul.dev.demo.entity.Location;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LocationRepository extends JpaRepository<Location, Long> {
    List<Location> findByParentIsNullOrderByPositionAsc();

    List<Location> findByParentIdOrderByPositionAsc(Long parentId);

    List<Location> findByLevelOrderByPositionAsc(Location.LocationLevel level);
}
