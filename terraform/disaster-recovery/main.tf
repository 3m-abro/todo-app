# Multi-Region Disaster Recovery Configuration for Todo App
# This configuration sets up disaster recovery across multiple AWS regions

terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Provider configuration for primary region
provider "aws" {
  alias  = "primary"
  region = var.primary_region
}

# Provider configuration for secondary region
provider "aws" {
  alias  = "secondary"
  region = var.secondary_region
}

# Data sources for availability zones
data "aws_availability_zones" "primary" {
  provider = aws.primary
  state    = "available"
}

data "aws_availability_zones" "secondary" {
  provider = aws.secondary
  state    = "available"
}

# VPC for primary region
resource "aws_vpc" "primary" {
  provider             = aws.primary
  cidr_block           = var.primary_vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "${var.project_name}-primary-vpc"
    Environment = var.environment
    Region      = var.primary_region
  }
}

# VPC for secondary region
resource "aws_vpc" "secondary" {
  provider             = aws.secondary
  cidr_block           = var.secondary_vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "${var.project_name}-secondary-vpc"
    Environment = var.environment
    Region      = var.secondary_region
  }
}

# Internet Gateway for primary region
resource "aws_internet_gateway" "primary" {
  provider = aws.primary
  vpc_id   = aws_vpc.primary.id

  tags = {
    Name        = "${var.project_name}-primary-igw"
    Environment = var.environment
  }
}

# Internet Gateway for secondary region
resource "aws_internet_gateway" "secondary" {
  provider = aws.secondary
  vpc_id   = aws_vpc.secondary.id

  tags = {
    Name        = "${var.project_name}-secondary-igw"
    Environment = var.environment
  }
}

# Public subnets for primary region
resource "aws_subnet" "primary_public" {
  count             = length(data.aws_availability_zones.primary.names)
  provider          = aws.primary
  vpc_id            = aws_vpc.primary.id
  cidr_block        = cidrsubnet(var.primary_vpc_cidr, 8, count.index)
  availability_zone = data.aws_availability_zones.primary.names[count.index]

  map_public_ip_on_launch = true

  tags = {
    Name        = "${var.project_name}-primary-public-${count.index + 1}"
    Environment = var.environment
    Type        = "public"
  }
}

# Public subnets for secondary region
resource "aws_subnet" "secondary_public" {
  count             = length(data.aws_availability_zones.secondary.names)
  provider          = aws.secondary
  vpc_id            = aws_vpc.secondary.id
  cidr_block        = cidrsubnet(var.secondary_vpc_cidr, 8, count.index)
  availability_zone = data.aws_availability_zones.secondary.names[count.index]

  map_public_ip_on_launch = true

  tags = {
    Name        = "${var.project_name}-secondary-public-${count.index + 1}"
    Environment = var.environment
    Type        = "public"
  }
}

# Private subnets for primary region
resource "aws_subnet" "primary_private" {
  count             = length(data.aws_availability_zones.primary.names)
  provider          = aws.primary
  vpc_id            = aws_vpc.primary.id
  cidr_block        = cidrsubnet(var.primary_vpc_cidr, 8, count.index + 10)
  availability_zone = data.aws_availability_zones.primary.names[count.index]

  tags = {
    Name        = "${var.project_name}-primary-private-${count.index + 1}"
    Environment = var.environment
    Type        = "private"
  }
}

# Private subnets for secondary region
resource "aws_subnet" "secondary_private" {
  count             = length(data.aws_availability_zones.secondary.names)
  provider          = aws.secondary
  vpc_id            = aws_vpc.secondary.id
  cidr_block        = cidrsubnet(var.secondary_vpc_cidr, 8, count.index + 10)
  availability_zone = data.aws_availability_zones.secondary.names[count.index]

  tags = {
    Name        = "${var.project_name}-secondary-private-${count.index + 1}"
    Environment = var.environment
    Type        = "private"
  }
}

# Route tables for primary region
resource "aws_route_table" "primary_public" {
  provider = aws.primary
  vpc_id   = aws_vpc.primary.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.primary.id
  }

  tags = {
    Name        = "${var.project_name}-primary-public-rt"
    Environment = var.environment
  }
}

resource "aws_route_table" "primary_private" {
  provider = aws.primary
  vpc_id   = aws_vpc.primary.id

  tags = {
    Name        = "${var.project_name}-primary-private-rt"
    Environment = var.environment
  }
}

# Route tables for secondary region
resource "aws_route_table" "secondary_public" {
  provider = aws.secondary
  vpc_id   = aws_vpc.secondary.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.secondary.id
  }

  tags = {
    Name        = "${var.project_name}-secondary-public-rt"
    Environment = var.environment
  }
}

resource "aws_route_table" "secondary_private" {
  provider = aws.secondary
  vpc_id   = aws_vpc.secondary.id

  tags = {
    Name        = "${var.project_name}-secondary-private-rt"
    Environment = var.environment
  }
}

# Route table associations for primary region
resource "aws_route_table_association" "primary_public" {
  count          = length(aws_subnet.primary_public)
  provider       = aws.primary
  subnet_id      = aws_subnet.primary_public[count.index].id
  route_table_id = aws_route_table.primary_public.id
}

resource "aws_route_table_association" "primary_private" {
  count          = length(aws_subnet.primary_private)
  provider       = aws.primary
  subnet_id      = aws_subnet.primary_private[count.index].id
  route_table_id = aws_route_table.primary_private.id
}

# Route table associations for secondary region
resource "aws_route_table_association" "secondary_public" {
  count          = length(aws_subnet.secondary_public)
  provider       = aws.secondary
  subnet_id      = aws_subnet.secondary_public[count.index].id
  route_table_id = aws_route_table.secondary_public.id
}

resource "aws_route_table_association" "secondary_private" {
  count          = length(aws_subnet.secondary_private)
  provider       = aws.secondary
  subnet_id      = aws_subnet.secondary_private[count.index].id
  route_table_id = aws_route_table.secondary_private.id
}

# RDS Subnet Groups for primary region
resource "aws_db_subnet_group" "primary" {
  provider   = aws.primary
  name       = "${var.project_name}-primary-db-subnet-group"
  subnet_ids = aws_subnet.primary_private[*].id

  tags = {
    Name        = "${var.project_name}-primary-db-subnet-group"
    Environment = var.environment
  }
}

# RDS Subnet Groups for secondary region
resource "aws_db_subnet_group" "secondary" {
  provider   = aws.secondary
  name       = "${var.project_name}-secondary-db-subnet-group"
  subnet_ids = aws_subnet.secondary_private[*].id

  tags = {
    Name        = "${var.project_name}-secondary-db-subnet-group"
    Environment = var.environment
  }
}

# RDS Instance for primary region
resource "aws_db_instance" "primary" {
  provider = aws.primary

  identifier = "${var.project_name}-primary-db"
  engine     = "postgres"
  engine_version = "14.9"
  instance_class = var.db_instance_class

  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type         = "gp2"
  storage_encrypted    = true

  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  vpc_security_group_ids = [aws_security_group.primary_db.id]
  db_subnet_group_name   = aws_db_subnet_group.primary.name

  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"

  skip_final_snapshot = false
  final_snapshot_identifier = "${var.project_name}-primary-db-final-snapshot"

  tags = {
    Name        = "${var.project_name}-primary-db"
    Environment = var.environment
  }
}

# RDS Instance for secondary region (read replica)
resource "aws_db_instance" "secondary" {
  provider = aws.secondary

  identifier = "${var.project_name}-secondary-db"
  engine     = "postgres"
  engine_version = "14.9"
  instance_class = var.db_instance_class

  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type         = "gp2"
  storage_encrypted    = true

  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  vpc_security_group_ids = [aws_security_group.secondary_db.id]
  db_subnet_group_name   = aws_db_subnet_group.secondary.name

  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"

  skip_final_snapshot = false
  final_snapshot_identifier = "${var.project_name}-secondary-db-final-snapshot"

  tags = {
    Name        = "${var.project_name}-secondary-db"
    Environment = var.environment
  }
}

# Security Groups for primary region
resource "aws_security_group" "primary_db" {
  provider = aws.primary
  name     = "${var.project_name}-primary-db-sg"
  vpc_id   = aws_vpc.primary.id

  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = [var.primary_vpc_cidr]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "${var.project_name}-primary-db-sg"
    Environment = var.environment
  }
}

# Security Groups for secondary region
resource "aws_security_group" "secondary_db" {
  provider = aws.secondary
  name     = "${var.project_name}-secondary-db-sg"
  vpc_id   = aws_vpc.secondary.id

  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = [var.secondary_vpc_cidr]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "${var.project_name}-secondary-db-sg"
    Environment = var.environment
  }
}

# S3 Bucket for cross-region replication
resource "aws_s3_bucket" "primary_backup" {
  provider = aws.primary
  bucket   = "${var.project_name}-primary-backup-${random_string.bucket_suffix.result}"

  tags = {
    Name        = "${var.project_name}-primary-backup"
    Environment = var.environment
  }
}

resource "aws_s3_bucket" "secondary_backup" {
  provider = aws.secondary
  bucket   = "${var.project_name}-secondary-backup-${random_string.bucket_suffix.result}"

  tags = {
    Name        = "${var.project_name}-secondary-backup"
    Environment = var.environment
  }
}

# Random string for bucket suffix
resource "random_string" "bucket_suffix" {
  length  = 8
  special = false
  upper   = false
}

# S3 Bucket versioning for primary
resource "aws_s3_bucket_versioning" "primary_backup" {
  provider = aws.primary
  bucket   = aws_s3_bucket.primary_backup.id
  versioning_configuration {
    status = "Enabled"
  }
}

# S3 Bucket versioning for secondary
resource "aws_s3_bucket_versioning" "secondary_backup" {
  provider = aws.secondary
  bucket   = aws_s3_bucket.secondary_backup.id
  versioning_configuration {
    status = "Enabled"
  }
}

# S3 Bucket encryption for primary
resource "aws_s3_bucket_server_side_encryption_configuration" "primary_backup" {
  provider = aws.primary
  bucket   = aws_s3_bucket.primary_backup.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# S3 Bucket encryption for secondary
resource "aws_s3_bucket_server_side_encryption_configuration" "secondary_backup" {
  provider = aws.secondary
  bucket   = aws_s3_bucket.secondary_backup.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Cross-region replication role
resource "aws_iam_role" "replication" {
  provider = aws.primary
  name     = "${var.project_name}-replication-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "s3.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name        = "${var.project_name}-replication-role"
    Environment = var.environment
  }
}

# Cross-region replication policy
resource "aws_iam_policy" "replication" {
  provider = aws.primary
  name     = "${var.project_name}-replication-policy"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObjectVersionForReplication",
          "s3:GetObjectVersionAcl",
          "s3:GetObjectVersionTagging"
        ]
        Resource = "${aws_s3_bucket.primary_backup.arn}/*"
      },
      {
        Effect = "Allow"
        Action = [
          "s3:ReplicateObject",
          "s3:ReplicateDelete",
          "s3:ReplicateTags"
        ]
        Resource = "${aws_s3_bucket.secondary_backup.arn}/*"
      },
      {
        Effect = "Allow"
        Action = [
          "s3:GetReplicationConfiguration",
          "s3:ListBucket"
        ]
        Resource = aws_s3_bucket.primary_backup.arn
      }
    ]
  })

  tags = {
    Name        = "${var.project_name}-replication-policy"
    Environment = var.environment
  }
}

# Attach replication policy to role
resource "aws_iam_role_policy_attachment" "replication" {
  provider   = aws.primary
  role       = aws_iam_role.replication.name
  policy_arn = aws_iam_policy.replication.arn
}

# Cross-region replication configuration
resource "aws_s3_bucket_replication_configuration" "replication" {
  provider = aws.primary
  bucket   = aws_s3_bucket.primary_backup.id
  role     = aws_iam_role.replication.arn

  rule {
    id     = "replicate-to-secondary"
    status = "Enabled"

    destination {
      bucket        = aws_s3_bucket.secondary_backup.arn
      storage_class = "STANDARD_IA"
    }
  }
}

# CloudWatch Alarms for disaster recovery
resource "aws_cloudwatch_metric_alarm" "primary_db_cpu" {
  provider            = aws.primary
  alarm_name          = "${var.project_name}-primary-db-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = "300"
  statistic           = "Average"
  threshold           = "80"
  alarm_description   = "This metric monitors primary database cpu utilization"
  alarm_actions       = [aws_sns_topic.disaster_recovery.arn]

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.primary.id
  }

  tags = {
    Name        = "${var.project_name}-primary-db-cpu"
    Environment = var.environment
  }
}

resource "aws_cloudwatch_metric_alarm" "primary_db_connections" {
  provider            = aws.primary
  alarm_name          = "${var.project_name}-primary-db-connections"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "DatabaseConnections"
  namespace           = "AWS/RDS"
  period              = "300"
  statistic           = "Average"
  threshold           = "80"
  alarm_description   = "This metric monitors primary database connections"
  alarm_actions       = [aws_sns_topic.disaster_recovery.arn]

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.primary.id
  }

  tags = {
    Name        = "${var.project_name}-primary-db-connections"
    Environment = var.environment
  }
}

# SNS Topic for disaster recovery notifications
resource "aws_sns_topic" "disaster_recovery" {
  provider = aws.primary
  name     = "${var.project_name}-disaster-recovery"

  tags = {
    Name        = "${var.project_name}-disaster-recovery"
    Environment = var.environment
  }
}

# SNS Topic subscription
resource "aws_sns_topic_subscription" "disaster_recovery" {
  provider  = aws.primary
  topic_arn = aws_sns_topic.disaster_recovery.arn
  protocol  = "email"
  endpoint  = var.notification_email
}

# Lambda function for disaster recovery automation
resource "aws_lambda_function" "disaster_recovery" {
  provider      = aws.primary
  filename      = "disaster_recovery_lambda.zip"
  function_name = "${var.project_name}-disaster-recovery"
  role          = aws_iam_role.lambda_disaster_recovery.arn
  handler       = "index.handler"
  runtime       = "python3.9"
  timeout       = 300

  environment {
    variables = {
      PRIMARY_REGION   = var.primary_region
      SECONDARY_REGION = var.secondary_region
      DB_IDENTIFIER    = aws_db_instance.primary.id
    }
  }

  tags = {
    Name        = "${var.project_name}-disaster-recovery"
    Environment = var.environment
  }
}

# IAM role for Lambda disaster recovery
resource "aws_iam_role" "lambda_disaster_recovery" {
  provider = aws.primary
  name     = "${var.project_name}-lambda-disaster-recovery"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name        = "${var.project_name}-lambda-disaster-recovery"
    Environment = var.environment
  }
}

# IAM policy for Lambda disaster recovery
resource "aws_iam_policy" "lambda_disaster_recovery" {
  provider = aws.primary
  name     = "${var.project_name}-lambda-disaster-recovery"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "rds:DescribeDBInstances",
          "rds:CreateDBInstanceReadReplica",
          "rds:PromoteReadReplica",
          "rds:ModifyDBInstance",
          "rds:DeleteDBInstance"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = "arn:aws:logs:*:*:*"
      }
    ]
  })

  tags = {
    Name        = "${var.project_name}-lambda-disaster-recovery"
    Environment = var.environment
  }
}

# Attach policy to role
resource "aws_iam_role_policy_attachment" "lambda_disaster_recovery" {
  provider   = aws.primary
  role       = aws_iam_role.lambda_disaster_recovery.name
  policy_arn = aws_iam_policy.lambda_disaster_recovery.arn
}

# CloudWatch Event Rule for disaster recovery
resource "aws_cloudwatch_event_rule" "disaster_recovery" {
  provider        = aws.primary
  name            = "${var.project_name}-disaster-recovery"
  description     = "Trigger disaster recovery Lambda function"
  event_pattern   = jsonencode({
    source      = ["aws.rds"]
    detail-type = ["RDS DB Instance Event"]
    detail = {
      EventCategories = ["failure", "notification"]
    }
  })

  tags = {
    Name        = "${var.project_name}-disaster-recovery"
    Environment = var.environment
  }
}

# CloudWatch Event Target
resource "aws_cloudwatch_event_target" "disaster_recovery" {
  provider  = aws.primary
  rule      = aws_cloudwatch_event_rule.disaster_recovery.name
  target_id = "DisasterRecoveryTarget"
  arn       = aws_lambda_function.disaster_recovery.arn
}

# Lambda permission for CloudWatch Events
resource "aws_lambda_permission" "disaster_recovery" {
  provider      = aws.primary
  statement_id  = "AllowExecutionFromCloudWatch"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.disaster_recovery.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.disaster_recovery.arn
}
