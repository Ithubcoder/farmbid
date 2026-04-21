package com.farmerbidding;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FarmerBiddingApplication {
    public static void main(String[] args) {
        SpringApplication.run(FarmerBiddingApplication.class, args);
    }
}
