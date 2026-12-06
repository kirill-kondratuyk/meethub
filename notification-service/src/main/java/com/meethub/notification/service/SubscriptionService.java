package com.meethub.notification.service;

import com.meethub.notification.dto.SubscriptionRequest;
import com.meethub.notification.entity.PushSubscription;
import com.meethub.notification.repository.PushSubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final PushSubscriptionRepository subscriptionRepository;

    @Value("${vapid.public-key}")
    private String vapidPublicKey;

    @Transactional
    public PushSubscription subscribe(SubscriptionRequest request) {
        PushSubscription subscription = new PushSubscription();
        subscription.setUserId(request.userId());
        subscription.setEndpoint(request.endpoint());
        subscription.setP256dh(request.p256dh());
        subscription.setAuth(request.auth());
        return subscriptionRepository.save(subscription);
    }

    @Transactional
    public void unsubscribe(String endpoint) {
        subscriptionRepository.deleteByEndpoint(endpoint);
    }

    public String getVapidPublicKey() {
        return vapidPublicKey;
    }
}
