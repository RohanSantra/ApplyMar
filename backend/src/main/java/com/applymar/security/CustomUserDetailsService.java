package com.applymar.security;
import com.applymar.features.user.repository.UserRepository; import org.springframework.security.core.userdetails.*; import org.springframework.stereotype.Service;
@Service
public class CustomUserDetailsService implements UserDetailsService {
 private final UserRepository users; public CustomUserDetailsService(UserRepository users){this.users=users;}
 @Override public UserDetails loadUserByUsername(String username)throws UsernameNotFoundException { return new CustomUserDetails(users.findByEmail(username.toLowerCase()).orElseThrow(() -> new UsernameNotFoundException("User not found"))); }
}
