#!/bin/bash

# Database backup script for Todo App
# This script creates automated backups of the PostgreSQL database

set -euo pipefail

# Configuration
BACKUP_DIR="/backups"
S3_BUCKET="${S3_BUCKET:-todo-app-backups}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-todo_db}"
DB_USER="${DB_USER:-todo_user}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
COMPRESSION="${COMPRESSION:-gzip}"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Generate backup filename with timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_backup_${TIMESTAMP}.sql"

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >&2
}

# Function to send backup to S3
upload_to_s3() {
    local file_path="$1"
    local s3_key="database/$(basename "$file_path")"
    
    log "Uploading backup to S3: s3://${S3_BUCKET}/${s3_key}"
    
    if aws s3 cp "$file_path" "s3://${S3_BUCKET}/${s3_key}"; then
        log "Successfully uploaded backup to S3"
        return 0
    else
        log "Failed to upload backup to S3"
        return 1
    fi
}

# Function to compress backup
compress_backup() {
    local file_path="$1"
    
    if [ "$COMPRESSION" = "gzip" ]; then
        log "Compressing backup with gzip"
        gzip "$file_path"
        echo "${file_path}.gz"
    elif [ "$COMPRESSION" = "bzip2" ]; then
        log "Compressing backup with bzip2"
        bzip2 "$file_path"
        echo "${file_path}.bz2"
    else
        log "No compression specified, keeping original file"
        echo "$file_path"
    fi
}

# Function to clean up old backups
cleanup_old_backups() {
    log "Cleaning up backups older than $RETENTION_DAYS days"
    
    # Clean up local backups
    find "$BACKUP_DIR" -name "${DB_NAME}_backup_*.sql*" -type f -mtime +$RETENTION_DAYS -delete
    
    # Clean up S3 backups
    aws s3 ls "s3://${S3_BUCKET}/database/" --recursive | \
    awk '$1 < "'$(date -d "$RETENTION_DAYS days ago" '+%Y-%m-%d')'" {print $4}' | \
    xargs -I {} aws s3 rm "s3://${S3_BUCKET}/{}"
    
    log "Cleanup completed"
}

# Function to verify backup integrity
verify_backup() {
    local backup_file="$1"
    
    log "Verifying backup integrity"
    
    if [ "$COMPRESSION" = "gzip" ] && [[ "$backup_file" == *.gz ]]; then
        if gzip -t "$backup_file"; then
            log "Backup integrity verified (gzip)"
            return 0
        else
            log "Backup integrity check failed (gzip)"
            return 1
        fi
    elif [ "$COMPRESSION" = "bzip2" ] && [[ "$backup_file" == *.bz2 ]]; then
        if bzip2 -t "$backup_file"; then
            log "Backup integrity verified (bzip2)"
            return 0
        else
            log "Backup integrity check failed (bzip2)"
            return 1
        fi
    else
        # For uncompressed backups, check if it's a valid SQL file
        if head -n 1 "$backup_file" | grep -q "PostgreSQL database dump"; then
            log "Backup integrity verified (SQL)"
            return 0
        else
            log "Backup integrity check failed (SQL)"
            return 1
        fi
    fi
}

# Function to create backup
create_backup() {
    log "Starting database backup"
    log "Database: ${DB_NAME}@${DB_HOST}:${DB_PORT}"
    
    # Create the backup
    if pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
        --verbose --no-password --format=plain --no-owner --no-privileges \
        --file="$BACKUP_FILE"; then
        log "Database backup created successfully: $BACKUP_FILE"
    else
        log "Failed to create database backup"
        exit 1
    fi
    
    # Verify backup integrity
    if ! verify_backup "$BACKUP_FILE"; then
        log "Backup integrity check failed, removing invalid backup"
        rm -f "$BACKUP_FILE"
        exit 1
    fi
    
    # Compress backup if specified
    COMPRESSED_BACKUP=$(compress_backup "$BACKUP_FILE")
    
    # Upload to S3
    if upload_to_s3 "$COMPRESSED_BACKUP"; then
        log "Backup uploaded to S3 successfully"
    else
        log "Failed to upload backup to S3"
        exit 1
    fi
    
    # Clean up local backup file
    rm -f "$BACKUP_FILE" "$COMPRESSED_BACKUP"
    
    log "Backup process completed successfully"
}

# Function to restore from backup
restore_backup() {
    local backup_file="$1"
    
    if [ -z "$backup_file" ]; then
        log "Error: No backup file specified for restore"
        exit 1
    fi
    
    log "Starting database restore from: $backup_file"
    
    # Check if backup file exists
    if [ ! -f "$backup_file" ]; then
        log "Error: Backup file not found: $backup_file"
        exit 1
    fi
    
    # Verify backup integrity before restore
    if ! verify_backup "$backup_file"; then
        log "Error: Backup integrity check failed, aborting restore"
        exit 1
    fi
    
    # Restore the backup
    if [ "$COMPRESSION" = "gzip" ] && [[ "$backup_file" == *.gz ]]; then
        gunzip -c "$backup_file" | psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"
    elif [ "$COMPRESSION" = "bzip2" ] && [[ "$backup_file" == *.bz2 ]]; then
        bunzip2 -c "$backup_file" | psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"
    else
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$backup_file"
    fi
    
    log "Database restore completed successfully"
}

# Function to list available backups
list_backups() {
    log "Available backups:"
    
    # List local backups
    if [ -d "$BACKUP_DIR" ]; then
        log "Local backups:"
        ls -la "$BACKUP_DIR"/*.sql* 2>/dev/null || log "No local backups found"
    fi
    
    # List S3 backups
    log "S3 backups:"
    aws s3 ls "s3://${S3_BUCKET}/database/" --recursive | sort -k1,2
}

# Main script logic
main() {
    case "${1:-backup}" in
        "backup")
            create_backup
            cleanup_old_backups
            ;;
        "restore")
            restore_backup "${2:-}"
            ;;
        "list")
            list_backups
            ;;
        "cleanup")
            cleanup_old_backups
            ;;
        *)
            echo "Usage: $0 {backup|restore <file>|list|cleanup}"
            echo ""
            echo "Commands:"
            echo "  backup   - Create a new database backup"
            echo "  restore  - Restore from a backup file"
            echo "  list     - List available backups"
            echo "  cleanup  - Clean up old backups"
            echo ""
            echo "Environment variables:"
            echo "  S3_BUCKET      - S3 bucket for backups (default: todo-app-backups)"
            echo "  DB_HOST        - Database host (default: localhost)"
            echo "  DB_PORT        - Database port (default: 5432)"
            echo "  DB_NAME        - Database name (default: todo_db)"
            echo "  DB_USER        - Database user (default: todo_user)"
            echo "  RETENTION_DAYS - Days to retain backups (default: 30)"
            echo "  COMPRESSION    - Compression method: gzip, bzip2, or none (default: gzip)"
            exit 1
            ;;
    esac
}

# Run main function
main "$@"
