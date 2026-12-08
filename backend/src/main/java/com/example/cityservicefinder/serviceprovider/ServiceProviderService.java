package com.example.cityservicefinder.serviceprovider;

import com.example.cityservicefinder.common.ResourceNotFoundException;
import com.example.cityservicefinder.user.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ServiceProviderService {

    private final ServiceProviderRepository providerRepository;
    private final UserRepository userRepository;

    public ServiceProviderService(ServiceProviderRepository providerRepository, UserRepository userRepository) {
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ServiceProviderResponse> search(String city, String category) {
        return providerRepository.search(normalizeFilter(city), normalizeFilter(category))
                .stream()
                .map(ServiceProviderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ServiceProviderResponse> findMine(String email) {
        return providerRepository.findAllByOwnerEmailIgnoreCaseOrderByCreatedAtDesc(email)
                .stream()
                .map(ServiceProviderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ServiceProviderResponse findById(Long id) {
        return ServiceProviderResponse.from(findProvider(id));
    }

    @Transactional
    public ServiceProviderResponse create(ServiceProviderRequest request, String ownerEmail) {
        var owner = userRepository.findByEmailIgnoreCase(ownerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        ServiceProvider provider = new ServiceProvider(
                request.name().trim(),
                request.phone().trim(),
                request.city().trim(),
                request.category(),
                request.description().trim(),
                owner);
        return ServiceProviderResponse.from(providerRepository.save(provider));
    }

    @Transactional
    public ServiceProviderResponse update(Long id, ServiceProviderRequest request, String ownerEmail) {
        ServiceProvider provider = findOwnedProvider(id, ownerEmail);
        provider.updateDetails(
                request.name().trim(),
                request.phone().trim(),
                request.city().trim(),
                request.category(),
                request.description().trim());
        return ServiceProviderResponse.from(providerRepository.save(provider));
    }

    @Transactional
    public void delete(Long id, String ownerEmail) {
        providerRepository.delete(findOwnedProvider(id, ownerEmail));
    }

    private ServiceProvider findProvider(Long id) {
        return providerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service listing not found"));
    }

    private ServiceProvider findOwnedProvider(Long id, String ownerEmail) {
        ServiceProvider provider = findProvider(id);
        if (!provider.getOwner().getEmail().equalsIgnoreCase(ownerEmail)) {
            throw new AccessDeniedException("Only the listing owner can change this service");
        }
        return provider;
    }

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
