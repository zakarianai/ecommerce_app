package com.example.eco_app.config;

import com.example.eco_app.EcoAppApplication;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(classes = EcoAppApplication.class, properties = {
        "spring.datasource.url=jdbc:h2:mem:console-security-tests;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=false",
        "spring.h2.console.enabled=true",
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
})
class H2ConsoleSecurityTests {

    @Autowired
    private List<SecurityFilterChain> securityFilterChains;

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Test
    void appliesDedicatedSecurityChainToH2Console() {
        MockHttpServletRequest consoleRequest = new MockHttpServletRequest(webApplicationContext.getServletContext());
        consoleRequest.setMethod("GET");
        consoleRequest.setRequestURI("/h2-console/");
        consoleRequest.setServletPath("/h2-console/");
        MockHttpServletRequest applicationRequest = new MockHttpServletRequest(webApplicationContext.getServletContext());
        applicationRequest.setMethod("GET");
        applicationRequest.setRequestURI("/private");
        applicationRequest.setServletPath("/private");

        assertThat(securityFilterChains).hasSize(2);
        assertThat(securityFilterChains.get(0).matches(consoleRequest)).isTrue();
        assertThat(securityFilterChains.get(0).matches(applicationRequest)).isFalse();
        assertThat(securityFilterChains.get(1).matches(applicationRequest)).isTrue();
    }
}