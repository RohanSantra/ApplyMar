package com.applymar.security;
import jakarta.servlet.http.*; import org.springframework.beans.factory.annotation.Value; import org.springframework.security.core.AuthenticationException; import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler; import org.springframework.stereotype.Component;
@Component
public class OAuth2FailureHandler extends SimpleUrlAuthenticationFailureHandler {
 public OAuth2FailureHandler(@Value("${applymar.frontend-url:http://localhost:5173}") String frontend){setDefaultFailureUrl(frontend+"/oauth-error");}
 @Override public void onAuthenticationFailure(HttpServletRequest r,HttpServletResponse s,AuthenticationException e)throws java.io.IOException, jakarta.servlet.ServletException { super.onAuthenticationFailure(r,s,e); }
}