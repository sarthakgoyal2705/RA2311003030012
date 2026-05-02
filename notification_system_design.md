# Notification System Design

This document details a scalable architecture for handling Email, SMS, and Push notifications. The system is designed to handle varying loads, rate limit abusive senders, prioritize important messages, and provide a reliable retry mechanism using exponential backoff.

## 1. High-Level Architecture

The notification system uses an asynchronous, queue-based architecture to decouple message ingestion from delivery.

```mermaid
graph TD
    Client[Client Applications] -->|POST /notifications| API[API Gateway]
    API --> RateLimiter{Rate Limiter (Redis)}
    RateLimiter -- Exceeded --> 429[429 Too Many Requests]
    RateLimiter -- Allowed --> Auth[Authentication & Validation]
    Auth --> Router[Notification Router]

    Router -->|High Priority| HighQueue[(High Priority Queue)]
    Router -->|Default Priority| DefaultQueue[(Default Priority Queue)]
    
    HighQueue --> Dispatcher[Message Dispatcher]
    DefaultQueue --> Dispatcher

    Dispatcher --> EmailWorker[Email Worker]
    Dispatcher --> SMSWorker[SMS Worker]
    Dispatcher --> PushWorker[Push Notification Worker]

    EmailWorker --> EmailProvider[External Email API (e.g. SendGrid)]
    SMSWorker --> SMSProvider[External SMS API (e.g. Twilio)]
    PushWorker --> PushProvider[External Push API (e.g. FCM/APNS)]

    EmailWorker -.->|Failure| RetryLogic[Retry Queue with Backoff]
    SMSWorker -.->|Failure| RetryLogic
    PushWorker -.->|Failure| RetryLogic
    RetryLogic -.-> Dispatcher
```

## 2. Core Components

### 2.1 API Gateway
The entry point for all notification requests. It performs initial payload validation and routes the request to the Rate Limiter.

### 2.2 Rate Limiter (Redis)
To prevent abuse, we implement a Sliding Window or Token Bucket algorithm using Redis. 
- **User-Level Quotas**: e.g., 100 emails/hour per user.
- **Service-Level Quotas**: Global limits to prevent exceeding third-party API limits.

### 2.3 Notification Router
Parses the incoming request to determine the required channel (Email, SMS, Push) and the priority of the message.
- **Priority Rules**: OTPs and Alerts go to the High Priority Queue. Newsletters and Marketing go to the Default Priority Queue.

### 2.4 Message Queues (e.g., RabbitMQ or Kafka)
Queues ensure reliable message buffering during high load spikes. We maintain separate queues based on priority to guarantee fast delivery of critical notifications.

### 2.5 Workers & Dispatcher
Dedicated worker pools consume messages from the queues and interface with specific third-party providers.

## 3. Reliability and Retries

### Exponential Backoff Strategy
If a third-party provider fails (e.g., 500 Internal Server Error, timeout), the worker pushes the message to a Dead Letter Queue (DLQ) or a specific Retry Queue.

```mermaid
sequenceDiagram
    participant Worker
    participant Provider
    participant Queue
    
    Worker->>Provider: Attempt 1
    Provider-->>Worker: 503 Service Unavailable
    Worker->>Queue: Requeue (Delay: 2s)
    
    Note over Worker,Queue: Waits 2 seconds
    Worker->>Provider: Attempt 2
    Provider-->>Worker: 503 Service Unavailable
    Worker->>Queue: Requeue (Delay: 4s)

    Note over Worker,Queue: Waits 4 seconds
    Worker->>Provider: Attempt 3
    Provider-->>Worker: 200 OK
```

- **Delay Formula**: `base_delay * (2 ^ attempt_number)` + jitter.
- **Jitter**: Adds randomness to avoid the "thundering herd" problem where all failed messages retry at the exact same millisecond.
- **Max Retries**: After 5 failed attempts, the message is permanently moved to a Dead Letter Queue for manual inspection.

## 4. Scalability Considerations
- **Stateless Workers**: The worker services can horizontally scale up and down based on queue length (e.g., using Kubernetes HPA).
- **Partitioning**: Message queues can be partitioned by user ID to maintain message ordering per user if required.
- **Idempotency**: External APIs should provide idempotency keys to ensure that a retried message is not sent twice to the end-user if the initial response was lost.
