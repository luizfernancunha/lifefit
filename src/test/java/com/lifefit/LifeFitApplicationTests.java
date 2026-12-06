package com.lifefit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

// A importação das academias grava no banco: fica desligada nos testes.
@SpringBootTest(properties = "lifefit.academias.importar=false")
class LifeFitApplicationTests {

    @Test
    void contextLoads() {
    }

}
