package com.applymar.demo;

import com.applymar.common.response.ApiResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Profile("(dev | render) & !prod")
@ConditionalOnProperty(name = "applymar.demo.enabled", havingValue = "true")
public class DemoController {
    private final DemoDataSeeder seeder;

    public DemoController(DemoDataSeeder seeder) { this.seeder = seeder; }

    @GetMapping("/api/public/demo-accounts")
    public ResponseEntity<ApiResponse<DemoAccounts.Access>> accounts() {
        var access = seeder.isSeeded()
                ? new DemoAccounts.Access(DemoAccounts.PASSWORD, DemoAccounts.ACCOUNTS)
                : new DemoAccounts.Access(null, List.of());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok("Development demo accounts", access));
    }
}
