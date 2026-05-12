package gul.dev.demo.service;

import gul.dev.demo.entity.Location;
import gul.dev.demo.repository.LocationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LocationService {

    private final LocationRepository locationRepository;

    public List<Location> getAllCountries() {
        return locationRepository.findByLevelOrderByPositionAsc(Location.LocationLevel.COUNTRY);
    }

    public List<Location> getChildren(Long parentId) {
        return locationRepository.findByParentIdOrderByPositionAsc(parentId);
    }

    public List<Location> getAllLocations() {
        return locationRepository.findByParentIsNullOrderByPositionAsc();
    }

    @Transactional
    public Location saveLocation(Location location) {
        if (location.getPosition() == null) {
            location.setPosition(0);
        }
        return locationRepository.save(location);
    }

    @Transactional
    public Location createChild(Long parentId, Location child) {
        Location parent = locationRepository.findById(parentId)
                .orElseThrow(() -> new RuntimeException("Parent location not found"));
        child.setParent(parent);

        // Auto-assign level based on parent
        if (parent.getLevel() == Location.LocationLevel.COUNTRY) {
            child.setLevel(Location.LocationLevel.GOVERNORATE);
        } else if (parent.getLevel() == Location.LocationLevel.GOVERNORATE) {
            child.setLevel(Location.LocationLevel.CITY);
        } else {
            throw new RuntimeException("Cannot add child to a CITY level location");
        }

        if (child.getPosition() == null) {
            child.setPosition(parent.getChildren().size());
        }
        return locationRepository.save(child);
    }

    @Transactional
    public void deleteLocation(Long id) {
        locationRepository.deleteById(id);
    }

    public Location getLocationById(Long id) {
        return locationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Location not found"));
    }

    @Transactional
    public void reorderLocations(List<Long> ids) {
        for (int i = 0; i < ids.size(); i++) {
            Long id = ids.get(i);
            Location loc = locationRepository.findById(id).orElse(null);
            if (loc != null) {
                loc.setPosition(i);
                locationRepository.save(loc);
            }
        }
    }
}
