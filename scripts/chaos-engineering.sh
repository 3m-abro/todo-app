#!/bin/bash

# Chaos Engineering Script for Todo App
# This script implements chaos engineering practices for resilience testing

set -euo pipefail

# Configuration
NAMESPACE=${NAMESPACE:-default}
LOG_FILE="/var/log/chaos-engineering.log"
SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-""}
CHAOS_DURATION=${CHAOS_DURATION:-300}  # 5 minutes default
RECOVERY_TIMEOUT=${RECOVERY_TIMEOUT:-600}  # 10 minutes default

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

# Install Chaos Mesh if not present
install_chaos_mesh() {
    log "Installing Chaos Mesh for chaos engineering"
    
    # Check if Chaos Mesh is already installed
    if kubectl get crd chaos.experiments.chaos-mesh.org &> /dev/null; then
        log "Chaos Mesh is already installed"
        return 0
    fi
    
    # Install Chaos Mesh
    curl -sSL https://mirrors.chaos-mesh.org/v2.6.0/install.sh | bash
    
    # Wait for Chaos Mesh to be ready
    kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=chaos-mesh -n chaos-mesh --timeout=300s
    
    log "Chaos Mesh installed successfully"
}

# Create chaos experiments namespace
create_chaos_namespace() {
    log "Creating chaos experiments namespace"
    
    kubectl create namespace chaos-experiments --dry-run=client -o yaml | kubectl apply -f -
    
    log "Chaos experiments namespace created"
}

# Pod failure chaos experiment
run_pod_failure_experiment() {
    local target_pod="$1"
    local duration="$2"
    
    log "Running pod failure experiment on $target_pod for ${duration}s"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: PodChaos
metadata:
  name: pod-failure-$(date +%s)
  namespace: chaos-experiments
spec:
  action: pod-failure
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  scheduler:
    cron: "@every 1h"
EOF

    send_notification "Pod failure chaos experiment started on $target_pod" "warning"
    log "Pod failure experiment created for $target_pod"
}

# Network chaos experiment
run_network_chaos_experiment() {
    local target_pod="$1"
    local duration="$2"
    local latency="${3:-100ms}"
    local loss="${4:-10%}"
    
    log "Running network chaos experiment on $target_pod for ${duration}s (latency: $latency, loss: $loss)"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: NetworkChaos
metadata:
  name: network-chaos-$(date +%s)
  namespace: chaos-experiments
spec:
  action: delay
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  delay:
    latency: "$latency"
    correlation: "100"
    jitter: "0ms"
  direction: to
  target:
    selector:
      namespaces:
        - $NAMESPACE
      labelSelectors:
        app: todo-app-backend
EOF

    send_notification "Network chaos experiment started on $target_pod (latency: $latency, loss: $loss)" "warning"
    log "Network chaos experiment created for $target_pod"
}

# CPU stress chaos experiment
run_cpu_stress_experiment() {
    local target_pod="$1"
    local duration="$2"
    local cpu_cores="${3:-1}"
    
    log "Running CPU stress experiment on $target_pod for ${duration}s (cores: $cpu_cores)"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: StressChaos
metadata:
  name: cpu-stress-$(date +%s)
  namespace: chaos-experiments
spec:
  action: stress-cpu
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  stressors:
    cpu:
      workers: $cpu_cores
      load: 100
EOF

    send_notification "CPU stress chaos experiment started on $target_pod (cores: $cpu_cores)" "warning"
    log "CPU stress experiment created for $target_pod"
}

# Memory stress chaos experiment
run_memory_stress_experiment() {
    local target_pod="$1"
    local duration="$2"
    local memory_size="${3:-512Mi}"
    
    log "Running memory stress experiment on $target_pod for ${duration}s (size: $memory_size)"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: StressChaos
metadata:
  name: memory-stress-$(date +%s)
  namespace: chaos-experiments
spec:
  action: stress-mem
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  stressors:
    memory:
      workers: 1
      size: "$memory_size"
EOF

    send_notification "Memory stress chaos experiment started on $target_pod (size: $memory_size)" "warning"
    log "Memory stress experiment created for $target_pod"
}

# Disk I/O chaos experiment
run_disk_io_chaos_experiment() {
    local target_pod="$1"
    local duration="$2"
    
    log "Running disk I/O chaos experiment on $target_pod for ${duration}s"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: IOChaos
metadata:
  name: disk-io-chaos-$(date +%s)
  namespace: chaos-experiments
spec:
  action: io-latency
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  ioLatency: "100ms"
  path: "/tmp"
  percent: 100
EOF

    send_notification "Disk I/O chaos experiment started on $target_pod" "warning"
    log "Disk I/O chaos experiment created for $target_pod"
}

# Time chaos experiment
run_time_chaos_experiment() {
    local target_pod="$1"
    local duration="$2"
    local time_offset="${3:-3600}"  # 1 hour
    
    log "Running time chaos experiment on $target_pod for ${duration}s (offset: ${time_offset}s)"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: TimeChaos
metadata:
  name: time-chaos-$(date +%s)
  namespace: chaos-experiments
spec:
  action: time-skew
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  timeOffset: "${time_offset}s"
  clockIds: ["CLOCK_REALTIME"]
EOF

    send_notification "Time chaos experiment started on $target_pod (offset: ${time_offset}s)" "warning"
    log "Time chaos experiment created for $target_pod"
}

# DNS chaos experiment
run_dns_chaos_experiment() {
    local target_pod="$1"
    local duration="$2"
    local dns_host="${3:-postgres-service}"
    local dns_ip="${4:-127.0.0.1}"
    
    log "Running DNS chaos experiment on $target_pod for ${duration}s (host: $dns_host -> $dns_ip)"
    
    cat <<EOF | kubectl apply -f -
apiVersion: chaos-mesh.org/v1alpha1
kind: DNSChaos
metadata:
  name: dns-chaos-$(date +%s)
  namespace: chaos-experiments
spec:
  action: error
  mode: one
  duration: "${duration}s"
  selector:
    namespaces:
      - $NAMESPACE
    labelSelectors:
      app: $target_pod
  patterns:
    - type: "A"
      name: "$dns_host"
      response: "$dns_ip"
EOF

    send_notification "DNS chaos experiment started on $target_pod (host: $dns_host -> $dns_ip)" "warning"
    log "DNS chaos experiment created for $target_pod"
}

# Monitor system health during chaos
monitor_system_health() {
    local experiment_name="$1"
    local duration="$2"
    
    log "Monitoring system health during chaos experiment: $experiment_name"
    
    local start_time=$(date +%s)
    local end_time=$((start_time + duration))
    
    while [[ $(date +%s) -lt $end_time ]]; do
        # Check pod status
        local unhealthy_pods
        unhealthy_pods=$(kubectl get pods -n "$NAMESPACE" --field-selector=status.phase!=Running --no-headers | wc -l)
        
        if [[ $unhealthy_pods -gt 0 ]]; then
            log "WARNING: $unhealthy_pods unhealthy pods detected during chaos experiment"
        fi
        
        # Check service endpoints
        local backend_endpoints
        backend_endpoints=$(kubectl get endpoints todo-app-backend -n "$NAMESPACE" -o jsonpath='{.subsets[0].addresses[*].ip}' 2>/dev/null | wc -w)
        
        if [[ $backend_endpoints -eq 0 ]]; then
            log "WARNING: No backend endpoints available during chaos experiment"
        fi
        
        # Check error rate
        local error_rate
        error_rate=$(kubectl exec -n monitoring prometheus-0 -- curl -s "http://localhost:9090/api/v1/query?query=rate(http_requests_total{status=~\"5..\"}[1m])" 2>/dev/null | jq -r '.data.result[0].value[1]' 2>/dev/null || echo "0")
        
        if (( $(echo "$error_rate > 0.1" | bc -l 2>/dev/null || echo "0") )); then
            log "WARNING: High error rate detected during chaos experiment: $error_rate"
        fi
        
        sleep 30
    done
    
    log "System health monitoring completed for experiment: $experiment_name"
}

# Clean up chaos experiments
cleanup_chaos_experiments() {
    log "Cleaning up chaos experiments"
    
    # Delete all chaos experiments
    kubectl delete podchaos,networkchaos,stresschaos,iochaos,timechaos,dnschaos --all -n chaos-experiments --ignore-not-found=true
    
    log "Chaos experiments cleaned up"
}

# Run comprehensive chaos engineering suite
run_chaos_suite() {
    local target_pod="$1"
    local duration="$2"
    
    log "Starting comprehensive chaos engineering suite for $target_pod"
    
    # Run different types of chaos experiments
    run_pod_failure_experiment "$target_pod" "$duration"
    sleep 60
    
    run_network_chaos_experiment "$target_pod" "$duration" "200ms" "5%"
    sleep 60
    
    run_cpu_stress_experiment "$target_pod" "$duration" "2"
    sleep 60
    
    run_memory_stress_experiment "$target_pod" "$duration" "256Mi"
    sleep 60
    
    run_disk_io_chaos_experiment "$target_pod" "$duration"
    sleep 60
    
    run_time_chaos_experiment "$target_pod" "$duration" "1800"
    sleep 60
    
    run_dns_chaos_experiment "$target_pod" "$duration" "postgres-service" "127.0.0.1"
    
    # Monitor system health during experiments
    monitor_system_health "comprehensive-suite" "$duration"
    
    log "Comprehensive chaos engineering suite completed for $target_pod"
}

# Generate chaos engineering report
generate_chaos_report() {
    local experiment_name="$1"
    
    log "Generating chaos engineering report for $experiment_name"
    
    local report_file="/tmp/chaos-engineering-report-$(date +%Y%m%d-%H%M%S).txt"
    
    cat > "$report_file" << EOF
# Chaos Engineering Report
Experiment: $experiment_name
Generated: $(date)

## System Status Before Chaos
EOF

    # Get system status before chaos
    kubectl get pods -n "$NAMESPACE" >> "$report_file" 2>/dev/null || echo "No pods found" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## System Status After Chaos" >> "$report_file"
    
    # Get system status after chaos
    kubectl get pods -n "$NAMESPACE" >> "$report_file" 2>/dev/null || echo "No pods found" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## Chaos Experiments Executed" >> "$report_file"
    kubectl get chaos -n chaos-experiments >> "$report_file" 2>/dev/null || echo "No chaos experiments found" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## System Recovery Status" >> "$report_file"
    
    # Check if all pods are healthy
    local unhealthy_pods
    unhealthy_pods=$(kubectl get pods -n "$NAMESPACE" --field-selector=status.phase!=Running --no-headers | wc -l)
    
    if [[ $unhealthy_pods -eq 0 ]]; then
        echo "All pods are healthy" >> "$report_file"
    else
        echo "$unhealthy_pods pods are unhealthy" >> "$report_file"
    fi
    
    log "Chaos engineering report generated: $report_file"
    send_notification "Chaos engineering report generated: $report_file" "info"
}

# Main function
main() {
    local action="${1:-help}"
    local target_pod="${2:-todo-app-backend}"
    local duration="${3:-$CHAOS_DURATION}"
    
    case "$action" in
        "install")
            check_kubectl
            check_cluster_access
            install_chaos_mesh
            create_chaos_namespace
            ;;
        "pod-failure")
            check_kubectl
            check_cluster_access
            run_pod_failure_experiment "$target_pod" "$duration"
            ;;
        "network")
            check_kubectl
            check_cluster_access
            run_network_chaos_experiment "$target_pod" "$duration"
            ;;
        "cpu-stress")
            check_kubectl
            check_cluster_access
            run_cpu_stress_experiment "$target_pod" "$duration"
            ;;
        "memory-stress")
            check_kubectl
            check_cluster_access
            run_memory_stress_experiment "$target_pod" "$duration"
            ;;
        "disk-io")
            check_kubectl
            check_cluster_access
            run_disk_io_chaos_experiment "$target_pod" "$duration"
            ;;
        "time")
            check_kubectl
            check_cluster_access
            run_time_chaos_experiment "$target_pod" "$duration"
            ;;
        "dns")
            check_kubectl
            check_cluster_access
            run_dns_chaos_experiment "$target_pod" "$duration"
            ;;
        "suite")
            check_kubectl
            check_cluster_access
            run_chaos_suite "$target_pod" "$duration"
            ;;
        "cleanup")
            check_kubectl
            check_cluster_access
            cleanup_chaos_experiments
            ;;
        "report")
            generate_chaos_report "$target_pod"
            ;;
        "help"|*)
            echo "Usage: $0 {install|pod-failure|network|cpu-stress|memory-stress|disk-io|time|dns|suite|cleanup|report} [target-pod] [duration]"
            echo ""
            echo "Examples:"
            echo "  $0 install"
            echo "  $0 pod-failure todo-app-backend 300"
            echo "  $0 network todo-app-frontend 600"
            echo "  $0 suite todo-app-backend 1800"
            echo "  $0 cleanup"
            echo "  $0 report todo-app-backend"
            ;;
    esac
}

# Run main function
main "$@"
