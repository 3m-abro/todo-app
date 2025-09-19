#!/bin/bash

# Setup Secrets Management Script
# This script sets up proper secrets management for the Todo App

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
NAMESPACE="todo-app"
SECRET_NAME="todo-app-secrets"
VAULT_NAMESPACE="vault"

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to generate random string
generate_random_string() {
    local length=${1:-32}
    openssl rand -base64 $length | tr -d "=+/" | cut -c1-$length
}

# Function to generate JWT secret
generate_jwt_secret() {
    openssl rand -base64 64 | tr -d "=+/" | cut -c1-64
}

# Function to generate database password
generate_db_password() {
    openssl rand -base64 32 | tr -d "=+/" | cut -c1-32
}

# Function to generate Redis password
generate_redis_password() {
    openssl rand -base64 32 | tr -d "=+/" | cut -c1-32
}

# Function to create Kubernetes secret
create_k8s_secret() {
    local secret_name=$1
    local namespace=$2
    local data_file=$3

    print_status "Creating Kubernetes secret: $secret_name in namespace: $namespace"
    
    kubectl create secret generic "$secret_name" \
        --from-env-file="$data_file" \
        --namespace="$namespace" \
        --dry-run=client -o yaml | kubectl apply -f -
    
    print_status "Secret created successfully"
}

# Function to create Vault secret
create_vault_secret() {
    local secret_path=$1
    local data_file=$2

    if ! command_exists vault; then
        print_error "Vault CLI not found. Please install Vault CLI first."
        exit 1
    fi

    print_status "Creating Vault secret: $secret_path"
    
    vault kv put "$secret_path" @ "$data_file"
    
    print_status "Vault secret created successfully"
}

# Function to create AWS Secrets Manager secret
create_aws_secret() {
    local secret_name=$1
    local data_file=$2

    if ! command_exists aws; then
        print_error "AWS CLI not found. Please install AWS CLI first."
        exit 1
    fi

    print_status "Creating AWS Secrets Manager secret: $secret_name"
    
    aws secretsmanager create-secret \
        --name "$secret_name" \
        --description "Todo App secrets" \
        --secret-string file://"$data_file" \
        --region us-west-2
    
    print_status "AWS secret created successfully"
}

# Function to create Azure Key Vault secret
create_azure_secret() {
    local vault_name=$1
    local secret_name=$2
    local data_file=$3

    if ! command_exists az; then
        print_error "Azure CLI not found. Please install Azure CLI first."
        exit 1
    fi

    print_status "Creating Azure Key Vault secret: $secret_name"
    
    az keyvault secret set \
        --vault-name "$vault_name" \
        --name "$secret_name" \
        --file "$data_file"
    
    print_status "Azure secret created successfully"
}

# Function to create Google Secret Manager secret
create_gcp_secret() {
    local project_id=$1
    local secret_id=$2
    local data_file=$3

    if ! command_exists gcloud; then
        print_error "Google Cloud CLI not found. Please install gcloud first."
        exit 1
    fi

    print_status "Creating Google Secret Manager secret: $secret_id"
    
    gcloud secrets create "$secret_id" \
        --data-file="$data_file" \
        --project="$project_id"
    
    print_status "Google secret created successfully"
}

# Main function
main() {
    print_status "Starting secrets setup for Todo App"
    
    # Create temporary directory for secrets
    TEMP_DIR=$(mktemp -d)
    SECRETS_FILE="$TEMP_DIR/secrets.env"
    
    # Generate secrets
    print_status "Generating secrets..."
    
    cat > "$SECRETS_FILE" << EOF
# Database Configuration
DATABASE_URL=postgresql://todoapp:$(generate_db_password)@postgres:5432/todoapp
DB_HOST=postgres
DB_PORT=5432
DB_NAME=todoapp
DB_USER=todoapp
DB_PASSWORD=$(generate_db_password)

# Redis Configuration
REDIS_URL=redis://:$(generate_redis_password)@redis:6379
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=$(generate_redis_password)

# JWT Configuration
JWT_SECRET=$(generate_jwt_secret)
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Application Configuration
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://todo-app.com
API_URL=https://api.todo-app.com

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@todo-app.com
SMTP_PASSWORD=$(generate_random_string 32)
SMTP_FROM=noreply@todo-app.com

# File Upload Configuration
UPLOAD_MAX_SIZE=10485760
UPLOAD_ALLOWED_TYPES=image/jpeg,image/png,image/gif,application/pdf

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
PROMETHEUS_ENDPOINT=http://prometheus:9090
GRAFANA_ENDPOINT=http://grafana:3000

# Security
BCRYPT_ROUNDS=12
SESSION_SECRET=$(generate_random_string 64)
CSRF_SECRET=$(generate_random_string 64)

# External APIs
GOOGLE_CLIENT_ID=$(generate_random_string 32)
GOOGLE_CLIENT_SECRET=$(generate_random_string 32)
GITHUB_CLIENT_ID=$(generate_random_string 32)
GITHUB_CLIENT_SECRET=$(generate_random_string 32)

# Backup Configuration
BACKUP_S3_BUCKET=todo-app-backups
BACKUP_S3_REGION=us-west-2
BACKUP_S3_ACCESS_KEY=$(generate_random_string 32)
BACKUP_S3_SECRET_KEY=$(generate_random_string 32)

# Logging
LOG_LEVEL=info
LOG_FORMAT=json
LOG_FILE=/app/logs/app.log

# Health Check
HEALTH_CHECK_INTERVAL=30000
HEALTH_CHECK_TIMEOUT=5000
EOF

    print_status "Secrets generated successfully"
    
    # Create namespace if it doesn't exist
    if ! kubectl get namespace "$NAMESPACE" >/dev/null 2>&1; then
        print_status "Creating namespace: $NAMESPACE"
        kubectl create namespace "$NAMESPACE"
    fi
    
    # Create Kubernetes secret
    create_k8s_secret "$SECRET_NAME" "$NAMESPACE" "$SECRETS_FILE"
    
    # Ask user which additional secret management system to use
    echo ""
    print_status "Choose additional secret management system:"
    echo "1) HashiCorp Vault"
    echo "2) AWS Secrets Manager"
    echo "3) Azure Key Vault"
    echo "4) Google Secret Manager"
    echo "5) None (Kubernetes only)"
    echo ""
    read -p "Enter your choice (1-5): " choice
    
    case $choice in
        1)
            print_status "Setting up HashiCorp Vault..."
            create_vault_secret "secret/todo-app" "$SECRETS_FILE"
            ;;
        2)
            print_status "Setting up AWS Secrets Manager..."
            create_aws_secret "todo-app-secrets" "$SECRETS_FILE"
            ;;
        3)
            print_status "Setting up Azure Key Vault..."
            read -p "Enter Azure Key Vault name: " vault_name
            create_azure_secret "$vault_name" "todo-app-secrets" "$SECRETS_FILE"
            ;;
        4)
            print_status "Setting up Google Secret Manager..."
            read -p "Enter Google Cloud project ID: " project_id
            create_gcp_secret "$project_id" "todo-app-secrets" "$SECRETS_FILE"
            ;;
        5)
            print_status "Using Kubernetes secrets only"
            ;;
        *)
            print_error "Invalid choice. Using Kubernetes secrets only."
            ;;
    esac
    
    # Clean up temporary files
    rm -rf "$TEMP_DIR"
    
    print_status "Secrets setup completed successfully!"
    print_warning "Please store the generated secrets securely and update your deployment configurations."
    
    # Display next steps
    echo ""
    print_status "Next steps:"
    echo "1. Update your deployment YAML files to reference the created secrets"
    echo "2. Test the secret access in your pods"
    echo "3. Set up secret rotation policies"
    echo "4. Configure RBAC for secret access"
    echo "5. Set up monitoring for secret access"
}

# Run main function
main "$@"


