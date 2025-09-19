#!/bin/bash

# Automated Rollback Script for Todo App
# This script implements automated rollback strategy for failed deployments

set -euo pipefail

# Configuration
NAMESPACE=${NAMESPACE:-default}
LOG_FILE="/var/log/automated-rollback.log"
SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-""}
ROLLBACK_THRESHOLD_ERROR_RATE=${ROLLBACK_THRESHOLD_ERROR_RATE:-10}  # Percentage
ROLLBACK_THRESHOLD_RESPONSE_TIME=${ROLLBACK_THRESHOLD_RESPONSE_TIME:-2000}  # Milliseconds
ROLLBACK_THRESHOLD_HEALTH_CHECK_FAILURES=${ROLLBACK_THRESHOLD_HEALTH_CHECK_FAILURES:-3}
ROLLBACK_WINDOW_MINUTES=${ROLLBACK_WINDOW_MINUTES:-10}

# Logging function
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

# Send notification function
send_notification() {
    local message="$1"
    local severity="${2:-info}"
    
    log "Sending notification: $message"
    
    if [[ -n "$SLACK_WEBHOOK_URL" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"[$severity] $message\"}" \
            "$SLACK_WEBHOOK_URL" || true
    fi
}

# Check if kubectl is available
check_kubectl() {
    if ! command -v kubectl &> /dev/null; then
        log "ERROR: kubectl is not installed or not in PATH"
        exit 1
    fi
}

# Check if cluster is accessible
check_cluster_access() {
    if ! kubectl cluster-info &> /dev/null; then
        log "ERROR: Cannot access Kubernetes cluster"
        exit 1
    fi
}

# Get current deployment status
get_deployment_status() {
    local deployment_name="$1"
    
    kubectl get deployment "$deployment_name" -n "$NAMESPACE" -o jsonpath='{.status.conditions[?(@.type=="Available")].status}' 2>/dev/null || echo "Unknown"
}

# Get deployment replicas
get_deployment_replicas() {
    local deployment_name="$1"
    
    kubectl get deployment "$deployment_name" -n "$NAMESPACE" -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0"
}

# Get deployment generation
get_deployment_generation() {
    local deployment_name="$1"
    
    kubectl get deployment "$deployment_name" -n "$NAMESPACE" -o jsonpath='{.metadata.generation}' 2>/dev/null || echo "0"
}

# Get deployment observed generation
get_deployment_observed_generation() {
    local deployment_name="$1"
    
    kubectl get deployment "$deployment_name" -n "$NAMESPACE" -o jsonpath='{.status.observedGeneration}' 2>/dev/null || echo "0"
}

# Check if deployment is healthy
is_deployment_healthy() {
    local deployment_name="$1"
    
    local status
    local ready_replicas
    local generation
    local observed_generation
    
    status=$(get_deployment_status "$deployment_name")
    ready_replicas=$(get_deployment_replicas "$deployment_name")
    generation=$(get_deployment_generation "$deployment_name")
    observed_generation=$(get_deployment_observed_generation "$deployment_name")
    
    # Check if deployment is available
    if [[ "$status" != "True" ]]; then
        log "Deployment $deployment_name is not available (status: $status)"
        return 1
    fi
    
    # Check if replicas are ready
    if [[ "$ready_replicas" -eq 0 ]]; then
        log "Deployment $deployment_name has no ready replicas"
        return 1
    fi
    
    # Check if generation matches observed generation
    if [[ "$generation" != "$observed_generation" ]]; then
        log "Deployment $deployment_name generation mismatch (generation: $generation, observed: $observed_generation)"
        return 1
    fi
    
    return 0
}

# Check error rate
check_error_rate() {
    local deployment_name="$1"
    
    # Get error rate from Prometheus (if available)
    local error_rate
    error_rate=$(kubectl exec -n monitoring prometheus-0 -- curl -s "http://localhost:9090/api/v1/query?query=rate(http_requests_total{status=~\"5..\"}[5m])" 2>/dev/null | jq -r '.data.result[0].value[1]' 2>/dev/null || echo "0")
    
    # Convert to percentage
    local error_percentage
    error_percentage=$(echo "$error_rate * 100" | bc -l 2>/dev/null || echo "0")
    
    log "Error rate for $deployment_name: ${error_percentage}%"
    
    # Check if error rate exceeds threshold
    if (( $(echo "$error_percentage > $ROLLBACK_THRESHOLD_ERROR_RATE" | bc -l) )); then
        log "Error rate ${error_percentage}% exceeds threshold ${ROLLBACK_THRESHOLD_ERROR_RATE}%"
        return 1
    fi
    
    return 0
}

# Check response time
check_response_time() {
    local deployment_name="$1"
    
    # Get response time from Prometheus (if available)
    local response_time
    response_time=$(kubectl exec -n monitoring prometheus-0 -- curl -s "http://localhost:9090/api/v1/query?query=histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))" 2>/dev/null | jq -r '.data.result[0].value[1]' 2>/dev/null || echo "0")
    
    # Convert to milliseconds
    local response_time_ms
    response_time_ms=$(echo "$response_time * 1000" | bc -l 2>/dev/null || echo "0")
    
    log "95th percentile response time for $deployment_name: ${response_time_ms}ms"
    
    # Check if response time exceeds threshold
    if (( $(echo "$response_time_ms > $ROLLBACK_THRESHOLD_RESPONSE_TIME" | bc -l) )); then
        log "Response time ${response_time_ms}ms exceeds threshold ${ROLLBACK_THRESHOLD_RESPONSE_TIME}ms"
        return 1
    fi
    
    return 0
}

# Check health check failures
check_health_check_failures() {
    local deployment_name="$1"
    
    # Get health check failures from pod events
    local health_check_failures
    health_check_failures=$(kubectl get events -n "$NAMESPACE" --field-selector involvedObject.name="$deployment_name" --field-selector reason=Unhealthy --sort-by='.lastTimestamp' | wc -l)
    
    log "Health check failures for $deployment_name: $health_check_failures"
    
    # Check if health check failures exceed threshold
    if [[ $health_check_failures -gt $ROLLBACK_THRESHOLD_HEALTH_CHECK_FAILURES ]]; then
        log "Health check failures $health_check_failures exceed threshold $ROLLBACK_THRESHOLD_HEALTH_CHECK_FAILURES"
        return 1
    fi
    
    return 0
}

# Check if deployment needs rollback
needs_rollback() {
    local deployment_name="$1"
    
    log "Checking if deployment $deployment_name needs rollback"
    
    # Check deployment health
    if ! is_deployment_healthy "$deployment_name"; then
        log "Deployment $deployment_name is not healthy"
        return 0
    fi
    
    # Check error rate
    if ! check_error_rate "$deployment_name"; then
        log "Deployment $deployment_name has high error rate"
        return 0
    fi
    
    # Check response time
    if ! check_response_time "$deployment_name"; then
        log "Deployment $deployment_name has high response time"
        return 0
    fi
    
    # Check health check failures
    if ! check_health_check_failures "$deployment_name"; then
        log "Deployment $deployment_name has too many health check failures"
        return 0
    fi
    
    log "Deployment $deployment_name is healthy, no rollback needed"
    return 1
}

# Get previous deployment revision
get_previous_revision() {
    local deployment_name="$1"
    
    kubectl rollout history deployment/"$deployment_name" -n "$NAMESPACE" --no-headers | tail -n 2 | head -n 1 | awk '{print $1}' 2>/dev/null || echo ""
}

# Perform rollback
perform_rollback() {
    local deployment_name="$1"
    local reason="$2"
    
    log "Performing rollback for deployment $deployment_name. Reason: $reason"
    
    # Get previous revision
    local previous_revision
    previous_revision=$(get_previous_revision "$deployment_name")
    
    if [[ -z "$previous_revision" ]]; then
        log "ERROR: No previous revision found for deployment $deployment_name"
        send_notification "Rollback failed for $deployment_name: No previous revision found" "critical"
        return 1
    fi
    
    # Perform rollback
    if kubectl rollout undo deployment/"$deployment_name" -n "$NAMESPACE" --to-revision="$previous_revision"; then
        log "Rollback successful for deployment $deployment_name to revision $previous_revision"
        send_notification "Rollback successful for $deployment_name to revision $previous_revision. Reason: $reason" "warning"
        
        # Wait for rollback to complete
        if kubectl rollout status deployment/"$deployment_name" -n "$NAMESPACE" --timeout=300s; then
            log "Rollback completed successfully for deployment $deployment_name"
            return 0
        else
            log "ERROR: Rollback timeout for deployment $deployment_name"
            send_notification "Rollback timeout for $deployment_name" "critical"
            return 1
        fi
    else
        log "ERROR: Rollback failed for deployment $deployment_name"
        send_notification "Rollback failed for $deployment_name" "critical"
        return 1
    fi
}

# Check if deployment is within rollback window
is_within_rollback_window() {
    local deployment_name="$1"
    
    # Get deployment creation time
    local creation_time
    creation_time=$(kubectl get deployment "$deployment_name" -n "$NAMESPACE" -o jsonpath='{.metadata.creationTimestamp}' 2>/dev/null || echo "")
    
    if [[ -z "$creation_time" ]]; then
        log "WARNING: Cannot determine creation time for deployment $deployment_name"
        return 1
    fi
    
    # Convert to timestamp
    local creation_timestamp
    creation_timestamp=$(date -d "$creation_time" +%s 2>/dev/null || echo "0")
    
    # Get current timestamp
    local current_timestamp
    current_timestamp=$(date +%s)
    
    # Calculate time difference in minutes
    local time_diff_minutes
    time_diff_minutes=$(( (current_timestamp - creation_timestamp) / 60 ))
    
    log "Deployment $deployment_name is $time_diff_minutes minutes old"
    
    # Check if within rollback window
    if [[ $time_diff_minutes -le $ROLLBACK_WINDOW_MINUTES ]]; then
        return 0
    else
        log "Deployment $deployment_name is outside rollback window ($time_diff_minutes > $ROLLBACK_WINDOW_MINUTES minutes)"
        return 1
    fi
}

# Monitor deployment and perform rollback if needed
monitor_deployment() {
    local deployment_name="$1"
    
    log "Starting monitoring for deployment $deployment_name"
    
    # Check if deployment exists
    if ! kubectl get deployment "$deployment_name" -n "$NAMESPACE" &> /dev/null; then
        log "ERROR: Deployment $deployment_name not found in namespace $NAMESPACE"
        return 1
    fi
    
    # Check if within rollback window
    if ! is_within_rollback_window "$deployment_name"; then
        log "Deployment $deployment_name is outside rollback window, skipping monitoring"
        return 0
    fi
    
    # Check if rollback is needed
    if needs_rollback "$deployment_name"; then
        local reason="Health check failed"
        
        # Determine specific reason
        if ! is_deployment_healthy "$deployment_name"; then
            reason="Deployment not healthy"
        elif ! check_error_rate "$deployment_name"; then
            reason="High error rate"
        elif ! check_response_time "$deployment_name"; then
            reason="High response time"
        elif ! check_health_check_failures "$deployment_name"; then
            reason="Too many health check failures"
        fi
        
        perform_rollback "$deployment_name" "$reason"
        return $?
    fi
    
    log "Deployment $deployment_name is healthy, no action needed"
    return 0
}

# Main function
main() {
    local deployment_name="${1:-}"
    
    if [[ -z "$deployment_name" ]]; then
        log "ERROR: Deployment name is required"
        echo "Usage: $0 <deployment-name>"
        exit 1
    fi
    
    log "Starting automated rollback monitoring for deployment: $deployment_name"
    
    check_kubectl
    check_cluster_access
    
    # Monitor deployment
    if monitor_deployment "$deployment_name"; then
        log "Monitoring completed successfully for deployment $deployment_name"
        exit 0
    else
        log "Monitoring failed for deployment $deployment_name"
        exit 1
    fi
}

# Run main function
main "$@"
