---
name: coderabbit
description: AI code review and audit specialist. Activate when the user requests a code review, security audit, PR analysis, or CodeRabbit inspection on unstaged/staged git changes or project files.
---

# CodeRabbit Code Review Specialist

This skill provides an automated CodeRabbit-style code review procedure, auditing project changes for correctness, security vulnerabilities, performance bottlenecks, and maintainability.

## Review Protocol

### 1. Identify Target Changes
- Check modified files, git status, or the designated target directory.
- Review diffs line-by-line against context files.

### 2. Multi-Perspective Analysis
Inspect code across four key dimensions:
- **Correctness & Logic**: Edge cases, null pointer / undefined handling, off-by-one errors, concurrency race conditions.
- **Security**: Injection risks (SQL, Command, XSS), insecure deserialization, sensitive data leakage, credential exposure.
- **Performance**: Algorithmic complexity, unnecessary allocations, unbounded loops, unindexed queries.
- **Style & Consistency**: Architectural cohesion, API naming conventions, error reporting readability.

### 3. Generate Structured Review Output
Format review findings in the standard CodeRabbit summary structure:

```markdown
## CodeRabbit Review Summary

### Walkthrough & Overview
[High-level synopsis of the changes and overall architecture impact]

### Actionable Feedback
#### Critical / High Severity
- **[File:Line]**: Issue description, impact, and concrete fix recommendation.

#### Medium Severity
- **[File:Line]**: Issue description and suggested optimization.

#### Minor / Nitpicks
- **[File:Line]**: Readability or documentation improvements.

### Verification Checklist
- [ ] Unit tests updated
- [ ] Breaking changes documented
```
