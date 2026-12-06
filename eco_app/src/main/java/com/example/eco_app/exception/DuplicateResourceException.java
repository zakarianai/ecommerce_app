package com.example.eco_app.exception;

public class DuplicateResourceException extends BusinessException {

    public DuplicateResourceException(String resource, String value) {
        super(resource + " already exists: " + value);
    }
}