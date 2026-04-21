# Security Policy

## Supported Usage

The repository is intended for local development, demos, and iterative product development.

## Reporting a Vulnerability

If you discover a security issue:

1. Do not open a public GitHub issue with exploit details.
2. Share a private report with the repository owner or maintainer.
3. Include:
   - A description of the issue
   - Reproduction steps
   - Affected files or routes
   - Potential impact

## Secret Management

- Never commit `.env`, `.env.local`, API keys, OAuth credentials, or cloud secrets
- Rotate any secret that was accidentally exposed
- Use repository or deployment platform secrets for shared environments

## Current Project Notes

- Demo mode uses local mock authentication and seeded data for safer local iteration
- Query execution is restricted to read-only statements in demo mode
- External AI services are optional and should be configured through environment variables only
