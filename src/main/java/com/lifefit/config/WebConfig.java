package com.lifefit.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    /** Pasta das fotos de perfil. No Railway, um volume montado aqui (LIFEFIT_UPLOADS), senão as fotos somem a cada deploy. */
    @Value("${lifefit.uploads-dir:uploads}")
    private String pastaUploads;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String local = Path.of(pastaUploads).toAbsolutePath().toUri().toString();
        registry.addResourceHandler("/uploads/**").addResourceLocations(local.endsWith("/") ? local : local + "/");
    }
}
