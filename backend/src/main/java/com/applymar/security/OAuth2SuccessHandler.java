package com.applymar.security;
import com.applymar.features.user.entity.User; import com.applymar.features.user.enums.AuthProvider; import com.applymar.features.user.repository.UserRepository; import jakarta.servlet.http.*; import org.springframework.security.core.Authentication; import org.springframework.security.oauth2.core.oidc.user.OidcUser; import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler; import org.springframework.stereotype.Component;
@Component
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {
 private final UserRepository users; private final String frontend;
 public OAuth2SuccessHandler(UserRepository users,@org.springframework.beans.factory.annotation.Value("${applymar.frontend-url:http://localhost:5173}") String frontend){this.users=users;this.frontend=frontend;setDefaultTargetUrl(frontend+"/oauth-success");}
 @Override public void onAuthenticationSuccess(HttpServletRequest r,HttpServletResponse s,Authentication authentication)throws java.io.IOException {
  OidcUser oidc=(OidcUser)authentication.getPrincipal(); String sub=oidc.getSubject(); String email=oidc.getEmail(); Boolean verified=oidc.getEmailVerified();
  if(sub==null||email==null||Boolean.FALSE.equals(verified)){s.sendRedirect(frontend+"/oauth-error");return;} 
  final String normalizedEmail=email.toLowerCase();
  final String displayName=oidc.getFullName()!=null?oidc.getFullName():normalizedEmail;
  final String avatar=oidc.getPicture();
  User u=users.findByGoogleId(sub).orElseGet(()->{
   var existing=users.findByEmail(normalizedEmail); if(existing.isPresent()) throw new IllegalStateException("EMAIL_ACCOUNT_CONFLICT");
   User n=new User(); n.setName(displayName); n.setEmail(normalizedEmail); n.setGoogleId(sub); n.setAuthProvider(AuthProvider.GOOGLE); n.setAvatarUrl(avatar); n.setEmailVerified(true); n.setEmailRemindersEnabled(true); return users.save(n);
  });
  r.getSession(true).setAttribute("SESSION_USER_ID",u.getId());
  var details=new CustomUserDetails(u);
  var applyAuth=new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(details,null,details.getAuthorities());
  var context=org.springframework.security.core.context.SecurityContextHolder.createEmptyContext();context.setAuthentication(applyAuth);org.springframework.security.core.context.SecurityContextHolder.setContext(context);
  r.getSession(true).setAttribute(org.springframework.security.web.context.HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,context);
  getRedirectStrategy().sendRedirect(r,s,getDefaultTargetUrl());
 }
}