---
name: ralph-loop
description: Autonomous iterative loop execution. Activate when the user requests continuous problem solving, automated TDD loops, or asks to run repeatedly until a specific completion promise or test suite passes.
---

# Ralph Loop Workflow

The **Ralph Loop** runs autonomous development cycles inspired by the external loop harness philosophy. It continuously iterates on an objective, evaluates feedback, fixes failures, and refuses to stop until the explicit exit criteria or completion promise token is fulfilled.

## Iteration Protocol

When running in Ralph Loop mode:

```
┌────────────────────────────────────────┐
│  1. Parse Objective & Exit Promise     │
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│  2. Execute Code / Implement Changes   │
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│  3. Run Verification Tests & Checks    │
└──────────────────┬─────────────────────┘
                   │
         Did tests pass?
         ├─── YES ───► Emit <promise>COMPLETE</promise> & Conclude
         └─── NO  ───► Analyze Error Log & Loop back to Step 2
```

### Step 1: Define the Completion Promise
- Identify the explicit finish condition:
  - Examples: All unit tests pass, specific exit token emitted, build completes with 0 errors.

### Step 2: Implement & Adjust
- Apply targeted code changes addressing the current blocker or requirement.

### Step 3: Run the Verification Suite
- Execute the test or validation command.
- Capture stdout and stderr.

### Step 4: Evaluate and Self-Correct
- If errors exist: Do not give up or ask the user to fix it manually. Inspect the error trace, determine the root cause, and implement the fix in the next loop cycle.
- If all checks pass: Output the completion promise and report task success.
