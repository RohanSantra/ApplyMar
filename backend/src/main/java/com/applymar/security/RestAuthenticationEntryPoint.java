package com.applymar.security;
import com.applymar.common.response.ErrorResponse; import com.fasterxml.jackson.databind.ObjectMapper; import jakarta.servlet.http.*; import org.springframework.security.core.AuthenticationException; import org.springframework.security.web.AuthenticationEntryPoint; import java.io.IOException; import java.util.Map;
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {
 private final ObjectMapper mapper=new ObjectMapper().findAndRegisterModules();
 public void commence(HttpServletRequest r,HttpServletResponse s,AuthenticationException e)throws IOException { s.setStatus(401); s.setContentType("application/json"); mapper.writeValue(s.getOutputStream(),new ErrorResponse(false,"Authentication required",null,Map.of())); }
}
