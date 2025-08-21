package com.datn.teeshirt.Config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.SchedulingConfigurer;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;

import java.util.concurrent.Executors;

/**
 * Configuration cho Scheduler
 */
@Configuration
public class SchedulerConfig implements SchedulingConfigurer {
    
    @Override
    public void configureTasks(ScheduledTaskRegistrar taskRegistrar) {
        // Sử dụng thread pool riêng cho scheduled tasks
        taskRegistrar.setScheduler(Executors.newScheduledThreadPool(5));
    }
}
