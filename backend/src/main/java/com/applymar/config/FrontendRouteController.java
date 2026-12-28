package com.applymar.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class FrontendRouteController {
    @GetMapping({"/oauth-success", "/oauth-error"})
    public String oauthResultPage() {
        return "forward:/index.html";
    }
}
