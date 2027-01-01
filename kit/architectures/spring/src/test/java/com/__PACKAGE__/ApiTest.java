package com.__PACKAGE__;

import com.__PACKAGE__.auth.TestUsers; // dp:auth
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

/** The whole API with a real database. Each test undoes what it saved. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest
@AutoConfigureMockMvc
@Import({ TestcontainersConfiguration.class, TestUsers.class }) // dp:auth
// dp:no-auth| @Import(TestcontainersConfiguration.class)
@Transactional
public @interface ApiTest {

}
