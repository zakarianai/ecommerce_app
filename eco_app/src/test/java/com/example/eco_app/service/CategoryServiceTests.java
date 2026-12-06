package com.example.eco_app.service;

import com.example.eco_app.entity.Category;
import com.example.eco_app.exception.DuplicateResourceException;
import com.example.eco_app.exception.InvalidOperationException;
import com.example.eco_app.repository.CategoryRepository;
import com.example.eco_app.repository.ProductRepository;
import com.example.eco_app.service.impl.CategoryServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTests {

    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private ProductRepository productRepository;

    private CategoryService categoryService;

    @BeforeEach
    void setUp() {
        categoryService = new CategoryServiceImpl(categoryRepository, productRepository);
    }

    @Test
    void createsCategoryWithNormalizedSlug() {
        when(categoryRepository.existsBySlugIgnoreCase("reusable")).thenReturn(false);
        when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Category category = categoryService.createCategory(" Reusable ", " ReUsable ", "  reusable goods ");

        assertThat(category.getName()).isEqualTo("Reusable");
        assertThat(category.getSlug()).isEqualTo("reusable");
        assertThat(category.getDescription()).isEqualTo("reusable goods");
    }

    @Test
    void rejectsDuplicateSlug() {
        when(categoryRepository.existsBySlugIgnoreCase("reusable")).thenReturn(true);

        assertThatThrownBy(() -> categoryService.createCategory("Reusable", "reusable", null))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void preventsDeletingCategoryUsedByProducts() {
        UUID categoryId = UUID.randomUUID();
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(Category.builder().id(categoryId).build()));
        when(productRepository.existsByCategory_Id(categoryId)).thenReturn(true);

        assertThatThrownBy(() -> categoryService.deleteCategory(categoryId))
                .isInstanceOf(InvalidOperationException.class);
        verify(categoryRepository, never()).delete(any(Category.class));
    }

    @Test
    void updatesCategoryAndDeletesAnUnusedCategory() {
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).name("Old").slug("old").build();
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(categoryRepository.existsBySlugIgnoreCase("new")).thenReturn(false);
        when(categoryRepository.save(category)).thenReturn(category);
        when(productRepository.existsByCategory_Id(categoryId)).thenReturn(false);

        Category updated = categoryService.updateCategory(categoryId, "New name", "New", null);
        categoryService.deleteCategory(categoryId);

        assertThat(updated.getName()).isEqualTo("New name");
        assertThat(updated.getSlug()).isEqualTo("new");
        verify(categoryRepository).delete(category);
    }
}