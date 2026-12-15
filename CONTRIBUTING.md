# Contributing to UniFi Protect Lawn Lapse

Thank you for your interest in contributing to this project! This guide will help you get started.

## Code of Conduct

Be respectful and constructive in all interactions. We're all here to build something useful together.

## How to Contribute

### Reporting Issues

1. **Check existing issues** first to avoid duplicates
2. **Include details**:
   - UniFi Protect version
   - Node.js version
   - Error messages and logs
   - Steps to reproduce

### Suggesting Features

1. Open an issue with the `enhancement` label
2. Describe the use case and benefits
3. Consider how it fits with the project's goals

### Submitting Pull Requests

1. **Fork the repository** and create a branch:

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**:
   - Follow the existing code style
   - Add/update tests if applicable
   - Update documentation

3. **Test your changes**:

   ```bash
   npm test                 # unit tests and syntax checks
   node lawn-lapse.js status
   npm run capture          # a real capture against your controller
   ```

4. **Format and lint** (the pre-push hook and CI run the same checks):

   ```bash
   npm run format
   npm run lint
   npm run lint:check && npm run format:check
   ```

5. **Commit with a clear message**:

   ```bash
   git commit -m "Add feature: description of what you added"
   ```

6. **Push and create a PR**:
   - Describe what changes you made
   - Explain why they're needed
   - Reference any related issues

## Development Setup

1. Clone your fork:

   ```bash
   git clone https://github.com/your-username/lawn-lapse.git
   cd lawn-lapse
   ```

2. Install dependencies (Node.js 22.20 or later; this also installs the pre-push hook):

   ```bash
   npm install
   ```

3. Run setup, which writes `~/lawn-lapse/lawn.config.json` (set `LAWN_LAPSE_CONFIG_DIR` to use another directory, for example a scratch one while developing):
   ```bash
   node lawn-lapse.js
   ```
   With a scratch directory, decline the offer to set up automatic captures: setup would replace your real cron job with one that ignores `LAWN_LAPSE_CONFIG_DIR` (see issue #36).

## Code Guidelines

### JavaScript Style

- ES modules (`import`/`export`), async/await
- Prettier's defaults decide formatting (double quotes, 80-column lines); don't format by hand
- Use meaningful variable names

### Git Commits

- Use present tense ("Add feature" not "Added feature")
- Keep first line under 50 characters
- Reference issues when relevant (#123)

### Testing

Tests live in `tests/` and run with `node --test`. Point `LAWN_LAPSE_CONFIG_DIR` at a temporary directory in any test that touches configuration or snapshots.

Before submitting:

- Verify capture works with your UniFi Protect setup
- Check that timelapse generation completes
- Ensure no credentials are hardcoded

## Security

**NEVER** commit:

- Passwords or usernames
- API tokens or cookies
- IP addresses or hostnames
- `lawn.config.json` or any `.env` files

If you accidentally commit sensitive data:

1. Remove it immediately
2. Force push the cleaned history
3. Rotate any exposed credentials

## Questions?

Feel free to open an issue for:

- Clarification on code
- Help with development setup
- Discussion about features

Thank you for contributing! 🎥
