# Contributing

Thanks for contributing to DataLens AI.

## Development Setup

1. Install Node.js 24 or newer.
2. Clone the repository.
3. Install dependencies with `npm install`.
4. Copy `.env.example` to `.env.local`.
5. Start the app with `npm run dev`.

## Branching

- Create a feature branch from `main`
- Keep pull requests focused and reasonably small
- Use descriptive branch names such as `feat/query-runner-joins` or `fix/chat-citations`

## Code Style

- Use TypeScript wherever possible
- Keep components small and composable
- Prefer server actions and shared utilities over duplicated logic
- Preserve the existing UI patterns unless the change intentionally improves design consistency
- Keep comments brief and meaningful

## Before Opening a Pull Request

- Run `npm run lint`
- Verify the affected user flow in the browser
- Update documentation if behavior or setup changed
- Avoid committing secrets or local environment files

## Pull Request Expectations

Include:

- What changed
- Why it changed
- How it was tested
- Screenshots for visible UI changes

## Scope Notes

This repository currently supports a local demo mode and optional external AI services. If your change affects either area, note that clearly in the PR description so reviewers can validate the right path.
