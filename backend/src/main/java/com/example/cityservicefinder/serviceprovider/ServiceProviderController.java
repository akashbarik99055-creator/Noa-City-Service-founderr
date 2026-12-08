package com.example.cityservicefinder.serviceprovider;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/services")
public class ServiceProviderController {

    private final ServiceProviderService providerService;

    public ServiceProviderController(ServiceProviderService providerService) {
        this.providerService = providerService;
    }

    @GetMapping
    public List<ServiceProviderResponse> search(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category) {
        return providerService.search(city, category);
    }

    @GetMapping("/mine")
    public List<ServiceProviderResponse> findMine(Authentication authentication) {
        return providerService.findMine(authentication.getName());
    }

    @GetMapping("/{id}")
    public ServiceProviderResponse findById(@PathVariable Long id) {
        return providerService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ServiceProviderResponse create(
            @Valid @RequestBody ServiceProviderRequest request,
            Authentication authentication) {
        return providerService.create(request, authentication.getName());
    }

    @PutMapping("/{id}")
    public ServiceProviderResponse update(
            @PathVariable Long id,
            @Valid @RequestBody ServiceProviderRequest request,
            Authentication authentication) {
        return providerService.update(id, request, authentication.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication authentication) {
        providerService.delete(id, authentication.getName());
    }
}
