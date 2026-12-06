package com.example.eco_app.service;

import com.example.eco_app.entity.Category;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface CategoryService {

    Category createCategory(String name, String slug, String description);

    Category updateCategory(UUID categoryId, String name, String slug, String description);

    void deleteCategory(UUID categoryId);

    Category getCategory(UUID categoryId);

    Page<Category> getAllCategories(Pageable pageable);

    Page<Category> searchCategories(String name, Pageable pageable);
}