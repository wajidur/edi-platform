# Contributing to EDI Platform

## Code Style

- Use TypeScript for all code
- Follow ESLint and Prettier configurations
- Run `npm run format` before committing

## Testing

- Write tests for new features
- Run `npm test` before submitting PRs
- Aim for >80% code coverage

## Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `phase/N-description` - Phase-based work
- `docs/description` - Documentation

## Commit Messages

Follow conventional commits:
```
type(scope): description

Optional body
```

Types: feat, fix, docs, test, refactor, chore

## Pull Request Process

1. Create feature branch from `main`
2. Make changes with tests
3. Run `npm run lint` and `npm run format`
4. Submit PR with description
5. Address review feedback

## Architecture Decisions

When adding major features:
- Document why the approach was chosen
- Highlight trade-offs
- Consider future extensibility
