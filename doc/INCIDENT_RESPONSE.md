# Incident Response Process

## Severity Levels

| Severity | Description | Response Time |
|----------|-------------|----------------|
| P0 - Critical | Complete outage, data loss, security breach | 15 minutes |
| P1 - High | Major feature down, significant user impact | 1 hour |
| P2 - Medium | Partial outage, degraded performance | 4 hours |
| P3 - Low | Minor issue, limited user impact | 24 hours |

## Incident Response Steps

### 1. Detection
- Monitor alerts from Sentry, Render, Supabase
- Check health endpoint: `GET /health`
- Review logs for error patterns

### 2. Triage
- Determine severity level
- Identify affected users and impact
- Assess potential data loss or security risk

### 3. Investigation
- Review logs with request IDs for correlation
- Check recent deployments or configuration changes
- Verify database connectivity and health
- Test affected features in staging if available

### 4. Mitigation
- Implement temporary fix if possible
- Rollback recent deployment if needed
- Disable non-critical features to preserve core functionality
- Escalate to Render/Supabase support if infrastructure issue

### 5. Resolution
- Apply permanent fix
- Verify fix resolves the issue
- Monitor for recurrence
- Document root cause and timeline

### 6. Post-Incident
- Write incident report (within 24 hours for P0/P1)
- Update runbooks with lessons learned
- Add monitoring or tests to prevent recurrence
- Communicate with stakeholders

## Communication

### Internal
- Notify team via Slack or email based on severity
- Provide regular updates (every 30 min for P0, every 2 hours for P1)
- Escalate to management if SLA at risk

### External
- P0: Public communication within 1 hour
- P1: Public communication within 4 hours
- P2/P3: Communication as needed

## Rollback Procedure

1. Identify last successful deployment
2. Rollback using Render dashboard or Git:
   ```bash
   git revert <commit-hash>
   git push origin develop
   ```
3. Verify rollback completed
4. Monitor health endpoint and logs
5. Confirm issue resolved

## Key Contacts

- Infrastructure: Render Dashboard, Supabase Dashboard
- Error Tracking: Sentry Dashboard
- Logs: Render logs, Sentry logs
- Code: GitHub repository

## Tools

- **Sentry**: Error tracking and alerting
- **Render**: Deployment logs and health metrics
- **Supabase**: Database logs and metrics
- **GitHub**: Version control and rollback
- **Health Endpoint**: `GET /health` - returns 200 or 503
