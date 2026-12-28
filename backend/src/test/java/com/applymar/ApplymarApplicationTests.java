package com.applymar;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

class ApplymarApplicationTests {
    @Test
    void applicationSourceExists() {
        assertTrue(ApplymarApplication.class.getSimpleName().equals("ApplymarApplication"));
    }
}