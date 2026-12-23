---
name: feature-implementation
description: Implement new features and modify existing features according to approved requirements, project architecture, and documented tests. Use when implementing a new feature or modifying an existing one.
---

# Feature Implementation Skill

## Purpose

Ensure that project features are implemented according to approved requirements, technical architecture, and documented tests.

## When to Use

Use this skill when:
- Implementing a new project feature.
- Modifying an existing feature.
- Reviewing or verifying a feature implementation.

## Brain Files to Read

Always read `CLAUDE.md` first and follow its project navigation instructions.

Before starting, read the relevant files:

1. `docs/PRODUCT.md`
2. `docs/FEATURES.md`
3. `docs/ARCHITECTURE.md`
4. Relevant decisions in `docs/decisions/`.
5. The relevant feature specification in `specs/`.
6. The corresponding test documentation in `tests/`.
7. `STATUS.md`, when relevant.

Read the relevant files and inspect existing code before making implementation decisions. Avoid reading unrelated files unnecessarily.

## Execution Steps

### 1. Understand the Request

- Identify the requested feature and its expected outcome.
- Locate its specification and corresponding tests.
- Ask for clarification if the request is unclear.

### 2. Review the Brain Files

- Read the required project documentation.
- Identify relevant business rules, acceptance criteria, and architecture decisions.
- Check for conflicts or missing information.

### 3. Check Requirements

- Verify that the feature has documented requirements.
- Review all related acceptance criteria and test cases.
- Stop and ask the user if important requirements are missing or contradictory.
- Do not implement the affected part until the conflict or missing decision has been resolved and documented.
- Distinguish confirmed decisions from proposed or unresolved requirements.

### 4. Prepare an Implementation Plan

- Identify the required backend and frontend changes.
- Follow the approved folder structure and module responsibilities.
- Present the plan before implementing.
- Wait for explicit user approval before modifying application code.
- Do not treat presenting the plan as approval.

### 5. Implement the Feature

- Follow the approved implementation plan.
- Use the confirmed project technology stack:
  - Backend: Node.js, NestJS, and TypeScript.
  - Frontend: Angular and TypeScript.
  - Validation: Zod.
  - Database: PostgreSQL.
  - ORM: Prisma.
- Do not introduce new dependencies or technologies without approval.
- Do not implement features outside the documented scope.

### 6. Run Tests and Verify

- Use Vitest for automated tests.
- Do not use Jest.
- Verify the implementation against the acceptance criteria.
- Check relevant business rules and clinic data isolation.
- Do not claim that tests passed unless they were actually executed successfully.
- Report any tests that could not be executed and explain why.
- Identify failures, blockers, or incomplete work.

### 7. Report the Results

- Summarize the implemented changes.
- Report actual test results.
- Identify failures, blockers, or incomplete work.
- Update `STATUS.md` and `EVIDENCE.md` when required by the task.
- Follow their existing documented structures and formats.
- Ensure documentation reflects the actual implementation state.
- Do not treat planned architecture or documented specifications as implemented features.

## Important Rules

- Never invent facts, requirements, or undocumented business rules.
- Never silently resolve conflicts between project documents.
- Ask the user when clarification or an explicit decision is needed.
- Do not change approved specifications or architecture without permission.
- Never start implementation before presenting the plan and receiving explicit user approval.
- Do not assume that planned modules, folders, or components have already been implemented.
- Keep implementation, tests, and project documentation consistent.
- Do not claim that an issue is resolved until the relevant changes have been verified.