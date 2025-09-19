#!/bin/bash

# Automated Remediation Script for Todo App
# This script implements automated remediation for common issues

set -euo pipefail

# Configuration
NAMESPACE=${NAMESPACE:-default}
LOG_FILE="/var/log/automated-remediation.log"
ALERT_WEBHOOK_URL=${ALERT_WEBHOOK_URL:-""}
SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-""}

# Logging function
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

# Send notification function
send_notification() {
    local message="$1"
    local severity="${2:-info}"
    
    log "Sending notification: $message"
    
    # Send to Slack if configured
    if [[ -n "$SLACK_WEBHOOK_URL" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"[$severity] $message\"}" \
            "$SLACK_WEBHOOK_URL" || true
    fi
    
    # Send to generic webhook if configured
    if [[ -n "$ALERT_WEBHOOK_URL" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"message\":\"$message\",\"severity\":\"$severity\"}" \
            "$ALERT_WEBHOOK_URL" || true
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

# Remediate high memory usage
remediate_high_memory() {
    local pod_name="$1"
    local memory_usage="$2"
    
    log "Remediating high memory usage for pod $pod_name (${memory_usage}%)"
    
    # Check if pod is already being restarted
    if kubectl get pod "$pod_name" -o jsonpath='{.metadata.annotations.remediation/restart-timestamp}' &> /dev/null; then
        log "Pod $pod_name already restarted recently, skipping"
        return 0
    fi
    
    # Restart the pod
    kubectl delete pod "$pod_name" --grace-period=30
    
    # Add annotation to prevent immediate restart
    kubectl annotate pod "$pod_name" remediation/restart-timestamp="$(date -u +%Y-%m-%dT%H:%M:%SZ)" --overwrite || true
    
    send_notification "Restarted pod $pod_name due to high memory usage (${memory_usage}%)" "warning"
    log "Successfully restarted pod $pod_name"
}

# Remediate high CPU usage
remediate_high_cpu() {
    local pod_name="$1"
    local cpu_usage="$2"
    
    log "Remediating high CPU usage for pod $pod_name (${cpu_usage}%)"
    
    # Scale up the deployment if possible
    local deployment_name
    deployment_name=$(kubectl get pod "$pod_name" -o jsonpath='{.metadata.labels.app}' 2>/dev/null || echo "")
    
    if [[ -n "$deployment_name" ]]; then
        local current_replicas
        current_replicas=$(kubectl get deployment "$deployment_name" -o jsonpath='{.spec.replicas}' 2>/dev/null || echo "0")
        
        if [[ "$current_replicas" -lt 10 ]]; then
            local new_replicas=$((current_replicas + 1))
            kubectl scale deployment "$deployment_name" --replicas="$new_replicas"
            send_notification "Scaled up deployment $deployment_name to $new_replicas replicas due to high CPU usage" "warning"
            log "Scaled up deployment $deployment_name to $new_replicas replicas"
        else
            log "Deployment $deployment_name already at maximum replicas (10)"
        fi
    fi
}

# Remediate pod crash loop
remediate_crash_loop() {
    local pod_name="$1"
    
    log "Remediating crash loop for pod $pod_name"
    
    # Get pod logs for analysis
    local logs
    logs=$(kubectl logs "$pod_name" --previous 2>/dev/null || echo "No previous logs available")
    
    # Check for common issues
    if echo "$logs" | grep -q "OutOfMemoryError"; then
        log "Detected OutOfMemoryError in pod $pod_name"
        # Increase memory limits
        local deployment_name
        deployment_name=$(kubectl get pod "$pod_name" -o jsonpath='{.metadata.labels.app}' 2>/dev/null || echo "")
        if [[ -n "$deployment_name" ]]; then
            kubectl patch deployment "$deployment_name" -p '{"spec":{"template":{"spec":{"containers":[{"name":"backend","resources":{"limits":{"memory":"1Gi"}}}]}}}}'
            send_notification "Increased memory limits for deployment $deployment_name due to OutOfMemoryError" "critical"
        fi
    elif echo "$logs" | grep -q "Database connection"; then
        log "Detected database connection issue in pod $pod_name"
        # Restart database connection
        kubectl delete pod "$pod_name" --grace-period=30
        send_notification "Restarted pod $pod_name due to database connection issues" "warning"
    else
        # Generic restart
        kubectl delete pod "$pod_name" --grace-period=30
        send_notification "Restarted pod $pod_name due to crash loop" "warning"
    fi
    
    log "Successfully remediated crash loop for pod $pod_name"
}

# Remediate failed health checks
remediate_health_check_failure() {
    local pod_name="$1"
    
    log "Remediating health check failure for pod $pod_name"
    
    # Check if it's a readiness probe failure
    local readiness_failures
    readiness_failures=$(kubectl get pod "$pod_name" -o jsonpath='{.status.containerStatuses[0].restartCount}' 2>/dev/null || echo "0")
    
    if [[ "$readiness_failures" -gt 3 ]]; then
        log "Multiple readiness probe failures detected for pod $pod_name"
        
        # Check if it's a database connectivity issue
        local logs
        logs=$(kubectl logs "$pod_name" --tail=50 2>/dev/null || echo "")
        
        if echo "$logs" | grep -q "database"; then
            log "Database connectivity issue detected"
            # Check database pod status
            local db_pod
            db_pod=$(kubectl get pods -l app=postgres -o jsonpath='{.items[0].metadata.name}' 2>/dev/null || echo "")
            
            if [[ -n "$db_pod" ]]; then
                kubectl delete pod "$db_pod" --grace-period=30
                send_notification "Restarted database pod $db_pod due to connectivity issues" "critical"
            fi
        fi
        
        # Restart the problematic pod
        kubectl delete pod "$pod_name" --grace-period=30
        send_notification "Restarted pod $pod_name due to health check failures" "warning"
    fi
    
    log "Successfully remediated health check failure for pod $pod_name"
}

# Remediate disk space issues
remediate_disk_space() {
    local node_name="$1"
    local disk_usage="$2"
    
    log "Remediating disk space issue on node $node_name (${disk_usage}% used)"
    
    # Clean up unused images
    kubectl get nodes "$node_name" -o jsonpath='{.status.images[*].names[*]}' | tr ' ' '\n' | sort -u | head -n -5 | xargs -r kubectl delete pod --field-selector spec.nodeName="$node_name" --grace-period=30 || true
    
    # Clean up completed jobs
    kubectl delete jobs --field-selector status.successful=1 --grace-period=30 || true
    
    # Clean up failed pods
    kubectl delete pods --field-selector status.phase=Failed --grace-period=30 || true
    
    send_notification "Cleaned up disk space on node $node_name (was ${disk_usage}% used)" "warning"
    log "Successfully remediated disk space issue on node $node_name"
}

# Main remediation function
main() {
    log "Starting automated remediation check"
    
    check_kubectl
    check_cluster_access
    
    # Check for high memory usage
    kubectl top pods --no-headers | while read -r pod_name namespace cpu memory; do
        if [[ "$pod_name" != "NAME" ]]; then
            # Extract memory percentage
            local memory_percent
            memory_percent=$(echo "$memory" | sed 's/[^0-9]//g')
            
            if [[ "$memory_percent" -gt 90 ]]; then
                remediate_high_memory "$pod_name" "$memory_percent"
            fi
        fi
    done
    
    # Check for high CPU usage
    kubectl top pods --no-headers | while read -r pod_name namespace cpu memory; do
        if [[ "$pod_name" != "NAME" ]]; then
            # Extract CPU percentage
            local cpu_percent
            cpu_percent=$(echo "$cpu" | sed 's/[^0-9]//g')
            
            if [[ "$cpu_percent" -gt 80 ]]; then
                remediate_high_cpu "$pod_name" "$cpu_percent"
            fi
        fi
    done
    
    # Check for crash loops
    kubectl get pods --no-headers | while read -r pod_name ready status restarts age; do
        if [[ "$status" == "CrashLoopBackOff" ]] || [[ "$status" == "Error" ]]; then
            remediate_crash_loop "$pod_name"
        fi
    done
    
    # Check for health check failures
    kubectl get pods --no-headers | while read -r pod_name ready status restarts age; do
        if [[ "$ready" != "1/1" ]] && [[ "$status" == "Running" ]]; then
            local restart_count
            restart_count=$(echo "$restarts" | sed 's/[^0-9]//g')
            
            if [[ "$restart_count" -gt 3 ]]; then
                remediate_health_check_failure "$pod_name"
            fi
        fi
    done
    
    # Check for disk space issues
    kubectl top nodes --no-headers | while read -r node_name cpu memory; do
        if [[ "$node_name" != "NAME" ]]; then
            # This is a simplified check - in practice, you'd need to check actual disk usage
            # For now, we'll skip this check
            continue
        fi
    done
    
    log "Automated remediation check completed"
}

# Run main function
main "$@"
