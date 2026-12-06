package com.lifefit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
// Tarefas periódicas: limpar os registros de acesso antigos e a contagem do limite de tentativas.
@EnableScheduling
public class LifeFitApplication {

    public static void main(String[] args) {
        SpringApplication.run(LifeFitApplication.class, args);
    }

}
