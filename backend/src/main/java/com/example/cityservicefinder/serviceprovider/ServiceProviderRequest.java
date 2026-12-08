package com.example.cityservicefinder.serviceprovider;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ServiceProviderRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Pattern(regexp = "[+0-9() .-]{7,30}", message = "Enter a valid phone number") String phone,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Pattern(
                regexp = "Rental Vehicles|Tractors|Trucks|Welders|Mechanics|Other Services",
                message = "Choose a listed service category") String category,
        @NotBlank @Size(max = 1000) String description) {
}
