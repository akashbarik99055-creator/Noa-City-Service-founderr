package com.example.cityservicefinder.serviceprovider;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ServiceProviderRepository extends JpaRepository<ServiceProvider, Long> {

    @Query("""
            SELECT provider FROM ServiceProvider provider
            WHERE (:city IS NULL OR LOWER(provider.city) LIKE LOWER(CONCAT('%', :city, '%')))
              AND (:category IS NULL OR provider.category = :category)
            ORDER BY provider.createdAt DESC
            """)
    List<ServiceProvider> search(@Param("city") String city, @Param("category") String category);

    List<ServiceProvider> findAllByOwnerEmailIgnoreCaseOrderByCreatedAtDesc(String email);
}
