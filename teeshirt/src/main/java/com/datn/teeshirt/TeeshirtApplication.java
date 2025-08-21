package com.datn.teeshirt;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TeeshirtApplication {

	public static void main(String[] args) {
		SpringApplication.run(TeeshirtApplication.class, args);
	}
}
