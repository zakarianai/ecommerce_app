package com.example.eco_app.exception;

import com.example.eco_app.dto.response.ApiErrorResponse;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class RestExceptionHandlerTests {

    @Test
    void mapsDatabaseConstraintConflictsToSafeConflictResponse() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRequestURI("/api/v1/users/me");

        var response = new RestExceptionHandler().handleDataIntegrityViolation(
                new DataIntegrityViolationException("sensitive database detail"), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        ApiErrorResponse body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.message()).isEqualTo("The request conflicts with existing data");
        assertThat(body.message()).doesNotContain("sensitive database detail");
    }
}