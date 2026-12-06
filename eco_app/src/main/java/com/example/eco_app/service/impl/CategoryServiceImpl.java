package com.example.eco_app.service.impl;

import com.example.eco_app.entity.Category;
import com.example.eco_app.exception.DuplicateResourceException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.exception.ResourceNotFoundException;
import com.example.eco_app.repository.CategoryRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.service.CategoryService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryServiceImpl(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    @Override
    public Category createCategory(String name, String slug, String description) {
        String normalizedName = requireText(name, "Category name");
        String normalizedSlug = normalizeSlug(slug);
        if (categoryRepository.existsBySlugIgnoreCase(normalizedSlug)) {
            throw new DuplicateResourceException("Category slug", normalizedSlug);
        }
        return categoryRepository.save(Category.builder()
                .name(normalizedName)
                .slug(normalizedSlug)
                .description(normalizeOptionalText(description))
                .build());
    }

    @Override
    public Category updateCategory(UUID categoryId, String name, String slug, String description) {
        Category category = getCategory(categoryId);
        String normalizedName = requireText(name, "Category name");
        String normalizedSlug = normalizeSlug(slug);
        if (!category.getSlug().equalsIgnoreCase(normalizedSlug)
                && categoryRepository.existsBySlugIgnoreCase(normalizedSlug)) {
            throw new DuplicateResourceException("Category slug", normalizedSlug);
        }
        category.setName(normalizedName);
        category.setSlug(normalizedSlug);
        category.setDescription(normalizeOptionalText(description));
        return categoryRepository.save(category);
    }

    @Override
    public void deleteCategory(UUID categoryId) {
        Category category = getCategory(categoryId);
        if (productRepository.existsByCategory_Id(categoryId)) {
            throw new InvalidOperationException("Category cannot be deleted while products reference it");
        }
        categoryRepository.delete(category);
    }

    @Override
    @Transactional(readOnly = true)
    public Category getCategory(UUID categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Category> getAllCategories(Pageable pageable) {
        return categoryRepository.findAll(pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Category> searchCategories(String name, Pageable pageable) {
        if (name == null || name.isBlank()) {
            return getAllCategories(pageable);
        }
        return categoryRepository.findByNameContainingIgnoreCase(name.trim(), pageable);
    }

    private String normalizeSlug(String slug) {
        return requireText(slug, "Category slug").toLowerCase(Locale.ROOT);
    }

    private String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new InvalidOperationException(field + " must not be blank");
        }
        return value.trim();
    }

    private String normalizeOptionalText(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}