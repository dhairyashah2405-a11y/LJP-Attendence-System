---
name: get-shit-done
description: Spec-driven, high-velocity execution framework preventing context rot. Activate when the user wants structured, atomic delivery through clear phases: discuss, map, plan, execute, and verify.
---

# Get Shit Done (GSD) Framework

The **Get Shit Done (GSD)** workflow turns chaotic "vibe coding" into disciplined, spec-driven development. It is designed to prevent **context rot** by keeping context fresh, dividing big goals into micro-milestones, and maintaining strict verification after every change.

## Core Phases

Follow the 5-phase execution lifecycle for any significant task or feature:

### 1. Discuss & Scope
- Pinpoint the exact requirements and exit criteria.
- Clarify assumptions early before writing any code.
- Define what is in-scope vs. out-of-scope.

### 2. Map & Explore
- Survey the existing codebase without making edits.
- Identify touchpoints, interfaces, affected schemas, and dependency chains.
- Document key findings.

### 3. Plan & Slice
- Break down the implementation into atomic slices (small, verifiable steps).
- Define explicit test/verification commands for each slice.
- Record the slice sequence in an `implementation_plan.md` or checklist.

### 4. Execute
- Work on **one slice at a time**.
- Never accumulate large unstaged changes across multiple components simultaneously.
- Keep modifications tightly targeted.

### 5. Verify & Lock
- Run automated tests or lint/build commands immediately after each slice.
- If a test fails, fix it immediately before touching the next slice.
- Provide a summary and lock in the milestone.

## Anti-Context-Rot Rules
1. **Fresh Context**: Do not pack unrelated tasks into a single run. Keep each sub-goal discrete.
2. **Spec First, Code Second**: Always produce or reference the specification before implementing.
3. **No Ghost Changes**: Every file modification must correlate directly to an active task item.
