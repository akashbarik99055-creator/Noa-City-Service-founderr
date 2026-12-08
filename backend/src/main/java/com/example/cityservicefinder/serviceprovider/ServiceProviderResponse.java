package com.example.cityservicefinder.serviceprovider;

import java.time.Instant;

public record ServiceProviderResponse(
        Long id,
        String name,
        String phone,
        String city,
        String category,
        String description,
        Long ownerId,
        Instant createdAt) {

    static ServiceProviderResponse from(ServiceProvider provider) {
        return new ServiceProviderResponse(
                provider.getId(),
                provider.getName(),
                provider.getPhone(),
                provider.getCity(),
                provider.getCategory(),
                provider.getDescription(),
                provider.getOwner().getId(),
                provider.getCreatedAt());
    }
}
