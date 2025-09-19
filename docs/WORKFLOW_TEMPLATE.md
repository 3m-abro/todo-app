# Workflow Template Configuration

## Template Selection
- **Template Name**: Web Application Template
- **Template ID**: web_app_v1
- **Suitability Score**: 95%
- **Reasoning**: Todo app matches web application characteristics with frontend UI and backend API

## Template Configuration
- **Total Duration**: 2-3 days
- **Complexity**: Medium
- **Parallel Execution**: Backend + Frontend development

### Phases
1. **Planning Phase** (4 hours)
   - Agents: prd-writer → project-manager → researcher
   - Duration: 4 hours
   - Parallel: false

2. **Architecture Phase** (2 hours)
   - Agents: architect
   - Duration: 2 hours
   - Parallel: false

3. **Development Phase** (8 hours)
   - Agents: backend-developer + frontend-developer
   - Duration: 8 hours
   - Parallel: true

4. **Quality Phase** (4 hours)
   - Agents: code-refactorer → security-auditor → qa-test
   - Duration: 4 hours
   - Parallel: false

5. **Deployment Phase** (2 hours)
   - Agents: devops → documentation
   - Duration: 2 hours
   - Parallel: false

6. **Analysis Phase** (1 hour)
   - Agents: workflow-analytics
   - Duration: 1 hour
   - Parallel: false

## Optimization Recommendations
- **Parallel Execution**: Run backend and frontend development simultaneously
- **Time Savings**: 4 hours through parallel development
- **Quality Gates**: Validate each phase before proceeding

## Next Step
Call @prd-writer to begin the planning phase.
