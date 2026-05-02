# Backend Evaluation

This repository contains the backend implementation for the campus hiring evaluation.

## Tasks Implemented
1. **Logging Middleware**: An Express middleware (`logging_middleware/`) that securely intercepts and forwards HTTP requests and responses to the logging service, conforming to the strict parameter constraints.
2. **Vehicle Maintenance Scheduler**: A Node.js service (`vehicle_maintence_scheduler/`) that solves the 0/1 Knapsack problem to maximize the impact of vehicle maintenance tasks given a set of depots and available mechanic-hours.
3. **Notification System**: 
   - A scalable architectural design document (`notification_system_design.md`).
   - A fully functional Express backend (`notification_app_be/`) that integrates the logging middleware for all incoming requests.

## Setup & Execution

1. Initialize the project:
   ```bash
   npm install
   ```

2. Testing the Vehicle Maintenance Scheduler:
   ```bash
   node vehicle_maintence_scheduler/index.js
   ```

3. Testing the Notification Backend (running on port 3000):
   ```bash
   npm start --prefix notification_app_be
   ```
