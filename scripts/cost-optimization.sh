#!/bin/bash

# Cost Optimization Script for Todo App
# This script implements various cost optimization strategies

set -euo pipefail

# Configuration
NAMESPACE=${NAMESPACE:-default}
LOG_FILE="/var/log/cost-optimization.log"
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

# Right-size resources based on actual usage
right_size_resources() {
    log "Starting resource right-sizing analysis"
    
    # Get resource usage for all pods
    local resource_usage
    resource_usage=$(kubectl top pods --all-namespaces --no-headers 2>/dev/null || echo "")
    
    if [[ -z "$resource_usage" ]]; then
        log "WARNING: Metrics server not available, skipping right-sizing"
        return 0
    fi
    
    # Analyze each pod's resource usage
    echo "$resource_usage" | while read -r namespace pod_name cpu memory; do
        if [[ "$pod_name" != "NAME" ]]; then
            # Extract CPU and memory values
            local cpu_millicores
            local memory_mb
            
            if [[ "$cpu" =~ m$ ]]; then
                cpu_millicores=$(echo "$cpu" | sed 's/m//')
            elif [[ "$cpu" =~ ^[0-9]+$ ]]; then
                cpu_millicores=$((cpu * 1000))
            else
                continue
            fi
            
            if [[ "$memory" =~ Mi$ ]]; then
                memory_mb=$(echo "$memory" | sed 's/Mi//')
            elif [[ "$memory" =~ Gi$ ]]; then
                memory_mb=$(($(echo "$memory" | sed 's/Gi//') * 1024))
            else
                continue
            fi
            
            # Get current resource requests and limits
            local current_cpu_request
            local current_memory_request
            local current_cpu_limit
            local current_memory_limit
            
            current_cpu_request=$(kubectl get pod "$pod_name" -n "$namespace" -o jsonpath='{.spec.containers[0].resources.requests.cpu}' 2>/dev/null || echo "0")
            current_memory_request=$(kubectl get pod "$pod_name" -n "$namespace" -o jsonpath='{.spec.containers[0].resources.requests.memory}' 2>/dev/null || echo "0")
            current_cpu_limit=$(kubectl get pod "$pod_name" -n "$namespace" -o jsonpath='{.spec.containers[0].resources.limits.cpu}' 2>/dev/null || echo "0")
            current_memory_limit=$(kubectl get pod "$pod_name" -n "$namespace" -o jsonpath='{.spec.containers[0].resources.limits.memory}' 2>/dev/null || echo "0")
            
            # Convert to millicores and MB for comparison
            local current_cpu_millicores=0
            local current_memory_mb=0
            
            if [[ "$current_cpu_request" =~ m$ ]]; then
                current_cpu_millicores=$(echo "$current_cpu_request" | sed 's/m//')
            elif [[ "$current_cpu_request" =~ ^[0-9]+$ ]]; then
                current_cpu_millicores=$((current_cpu_request * 1000))
            fi
            
            if [[ "$current_memory_request" =~ Mi$ ]]; then
                current_memory_mb=$(echo "$current_memory_request" | sed 's/Mi//')
            elif [[ "$current_memory_request" =~ Gi$ ]]; then
                current_memory_mb=$(($(echo "$current_memory_request" | sed 's/Gi//') * 1024))
            fi
            
            # Calculate recommended resources (add 20% buffer)
            local recommended_cpu_millicores
            local recommended_memory_mb
            
            recommended_cpu_millicores=$((cpu_millicores * 120 / 100))
            recommended_memory_mb=$((memory_mb * 120 / 100))
            
            # Check if current resources are significantly over-provisioned
            local cpu_over_provisioned=false
            local memory_over_provisioned=false
            
            if [[ $current_cpu_millicores -gt $((recommended_cpu_millicores * 150 / 100)) ]]; then
                cpu_over_provisioned=true
            fi
            
            if [[ $current_memory_mb -gt $((recommended_memory_mb * 150 / 100)) ]]; then
                memory_over_provisioned=true
            fi
            
            if [[ "$cpu_over_provisioned" == "true" ]] || [[ "$memory_over_provisioned" == "true" ]]; then
                log "Pod $pod_name in namespace $namespace is over-provisioned:"
                log "  Current CPU: ${current_cpu_request} (${current_cpu_millicores}m), Used: ${cpu_millicores}m, Recommended: ${recommended_cpu_millicores}m"
                log "  Current Memory: ${current_memory_request} (${current_memory_mb}Mi), Used: ${memory_mb}Mi, Recommended: ${recommended_memory_mb}Mi"
                
                # Generate patch for resource optimization
                local patch_file="/tmp/resource-patch-${pod_name}.json"
                cat > "$patch_file" << EOF
{
  "spec": {
    "containers": [
      {
        "name": "$(kubectl get pod "$pod_name" -n "$namespace" -o jsonpath='{.spec.containers[0].name}')",
        "resources": {
          "requests": {
            "cpu": "${recommended_cpu_millicores}m",
            "memory": "${recommended_memory_mb}Mi"
          },
          "limits": {
            "cpu": "$((recommended_cpu_millicores * 200 / 100))m",
            "memory": "$((recommended_memory_mb * 200 / 100))Mi"
          }
        }
      }
    ]
  }
}
EOF
                
                log "Generated resource patch for $pod_name: $patch_file"
                send_notification "Resource optimization recommended for pod $pod_name in namespace $namespace" "warning"
            fi
        fi
    done
    
    log "Resource right-sizing analysis completed"
}

# Implement horizontal pod autoscaling
setup_hpa() {
    log "Setting up Horizontal Pod Autoscaler for cost optimization"
    
    # Create HPA for backend
    kubectl apply -f - << EOF
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: todo-app-backend-hpa
  namespace: $NAMESPACE
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: todo-app-backend
  minReplicas: 1
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 10
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
      - type: Pods
        value: 2
        periodSeconds: 60
      selectPolicy: Max
EOF

    # Create HPA for frontend
    kubectl apply -f - << EOF
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: todo-app-frontend-hpa
  namespace: $NAMESPACE
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: todo-app-frontend
  minReplicas: 1
  maxReplicas: 5
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 10
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
      - type: Pods
        value: 1
        periodSeconds: 60
      selectPolicy: Max
EOF

    log "HPA setup completed"
}

# Implement vertical pod autoscaling
setup_vpa() {
    log "Setting up Vertical Pod Autoscaler for cost optimization"
    
    # Install VPA CRD if not exists
    kubectl apply -f https://github.com/kubernetes/autoscaler/releases/download/vertical-pod-autoscaler-0.13.0/vpa-release.yaml || true
    
    # Create VPA for backend
    kubectl apply -f - << EOF
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: todo-app-backend-vpa
  namespace: $NAMESPACE
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: todo-app-backend
  updatePolicy:
    updateMode: "Auto"
  resourcePolicy:
    containerPolicies:
    - containerName: backend
      minAllowed:
        cpu: 50m
        memory: 64Mi
      maxAllowed:
        cpu: 1000m
        memory: 1Gi
      controlledResources: ["cpu", "memory"]
EOF

    # Create VPA for frontend
    kubectl apply -f - << EOF
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: todo-app-frontend-vpa
  namespace: $NAMESPACE
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: todo-app-frontend
  updatePolicy:
    updateMode: "Auto"
  resourcePolicy:
    containerPolicies:
    - containerName: frontend
      minAllowed:
        cpu: 50m
        memory: 64Mi
      maxAllowed:
        cpu: 500m
        memory: 512Mi
      controlledResources: ["cpu", "memory"]
EOF

    log "VPA setup completed"
}

# Implement cluster autoscaling
setup_cluster_autoscaler() {
    log "Setting up Cluster Autoscaler for cost optimization"
    
    # Create Cluster Autoscaler deployment
    kubectl apply -f - << EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: cluster-autoscaler
  namespace: kube-system
  labels:
    app: cluster-autoscaler
spec:
  replicas: 1
  selector:
    matchLabels:
      app: cluster-autoscaler
  template:
    metadata:
      labels:
        app: cluster-autoscaler
    spec:
      serviceAccountName: cluster-autoscaler
      containers:
      - image: k8s.gcr.io/autoscaling/cluster-autoscaler:v1.24.0
        name: cluster-autoscaler
        resources:
          limits:
            cpu: 100m
            memory: 300Mi
          requests:
            cpu: 100m
            memory: 300Mi
        command:
        - ./cluster-autoscaler
        - --v=4
        - --stderrthreshold=info
        - --cloud-provider=aws
        - --skip-nodes-with-local-storage=false
        - --expander=least-waste
        - --node-group-auto-discovery=asg:tag=k8s.io/cluster-autoscaler/enabled,k8s.io/cluster-autoscaler/todo-app-cluster
        - --balance-similar-node-groups
        - --scale-down-enabled=true
        - --scale-down-delay-after-add=10m
        - --scale-down-unneeded-time=10m
        - --max-node-provision-time=15m
        env:
        - name: AWS_REGION
          value: us-west-2
        - name: AWS_AVAILABILITY_ZONES
          value: us-west-2a,us-west-2b,us-west-2c
EOF

    log "Cluster Autoscaler setup completed"
}

# Implement spot instances for non-critical workloads
setup_spot_instances() {
    log "Setting up spot instances for cost optimization"
    
    # Create node pool for spot instances
    kubectl apply -f - << EOF
apiVersion: v1
kind: ConfigMap
metadata:
  name: spot-instance-config
  namespace: $NAMESPACE
data:
  node-selector.yaml: |
    nodeSelector:
      node.kubernetes.io/instance-type: spot
  tolerations.yaml: |
    tolerations:
    - key: "spot-instance"
      operator: "Equal"
      value: "true"
      effect: "NoSchedule"
EOF

    log "Spot instance configuration completed"
}

# Implement resource quotas
setup_resource_quotas() {
    log "Setting up resource quotas for cost control"
    
    # Create resource quota for namespace
    kubectl apply -f - << EOF
apiVersion: v1
kind: ResourceQuota
metadata:
  name: todo-app-quota
  namespace: $NAMESPACE
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    persistentvolumeclaims: "10"
    services: "10"
    secrets: "20"
    configmaps: "20"
    pods: "50"
    replicationcontrollers: "10"
    resourcequotas: "1"
    services.loadbalancers: "2"
    services.nodeports: "2"
EOF

    # Create limit range
    kubectl apply -f - << EOF
apiVersion: v1
kind: LimitRange
metadata:
  name: todo-app-limits
  namespace: $NAMESPACE
spec:
  limits:
  - default:
      cpu: "500m"
      memory: "512Mi"
    defaultRequest:
      cpu: "100m"
      memory: "128Mi"
    type: Container
  - max:
      cpu: "2"
      memory: "4Gi"
    min:
      cpu: "50m"
      memory: "64Mi"
    type: Container
  - max:
      storage: "10Gi"
    min:
      storage: "1Gi"
    type: PersistentVolumeClaim
EOF

    log "Resource quotas setup completed"
}

# Generate cost optimization report
generate_cost_report() {
    log "Generating cost optimization report"
    
    local report_file="/tmp/cost-optimization-report-$(date +%Y%m%d-%H%M%S).txt"
    
    cat > "$report_file" << EOF
# Todo App Cost Optimization Report
Generated: $(date)

## Resource Usage Analysis
EOF

    # Get current resource usage
    kubectl top nodes --no-headers >> "$report_file" 2>/dev/null || echo "Metrics server not available" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## Pod Resource Usage" >> "$report_file"
    kubectl top pods --all-namespaces --no-headers >> "$report_file" 2>/dev/null || echo "Metrics server not available" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## Resource Quotas" >> "$report_file"
    kubectl get resourcequota -n "$NAMESPACE" >> "$report_file" 2>/dev/null || echo "No resource quotas found" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## HPA Status" >> "$report_file"
    kubectl get hpa -n "$NAMESPACE" >> "$report_file" 2>/dev/null || echo "No HPA found" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "## VPA Status" >> "$report_file"
    kubectl get vpa -n "$NAMESPACE" >> "$report_file" 2>/dev/null || echo "No VPA found" >> "$report_file"
    
    log "Cost optimization report generated: $report_file"
    send_notification "Cost optimization report generated: $report_file" "info"
}

# Main function
main() {
    log "Starting cost optimization process"
    
    check_kubectl
    check_cluster_access
    
    # Run cost optimization strategies
    right_size_resources
    setup_hpa
    setup_vpa
    setup_cluster_autoscaler
    setup_spot_instances
    setup_resource_quotas
    generate_cost_report
    
    log "Cost optimization process completed"
}

# Run main function
main "$@"
