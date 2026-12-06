package com.example.eco_app.repository;

import com.example.eco_app.entity.Category;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    Optional<Category> findBySlug(String slug);

    boolean existsBySlugIgnoreCase(String slug);

    Page<Category> findByNameContainingIgnoreCase(String name, Pageable pageable);
}