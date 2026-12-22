# Feature Implementation Skill

## Purpose
Ensure that project features are implemented according to the approved requirements, technical architecture, and documented tests.

## When to Use
Use this skill when:
- Implementing a new project feature.
- Modifying an existing feature.
- Reviewing or verifying a feature implementation.

## Brain Files to Read
Before starting, read:

1. `CLAUDE.md`
2. `docs/PRODUCT.md`
3. `docs/FEATURES.md`
4. `docs/ARCHITECTURE.md`
5. Relevant decisions in `docs/decisions/`.
6. The relevant feature specification in `specs/`.
7. The corresponding test documentation in `tests/`.
8. `STATUS.md`, if available.

Read the relevant files and inspect existing code before making implementation decisions.

## Execution Steps

1. **Understand the Request**
   - Identify the requested feature and its expected outcome.
   - Locate its specification and corresponding tests.
   - Ask for clarification if the request is unclear.

2. **Review the Brain Files**
   - Read the required project documentation.
   - Identify relevant business rules, acceptance criteria, and architecture decisions.
   - Check for conflicts or missing information.

3. **Check Requirements**
   - Verify that the feature has documented requirements.
   - Review all related acceptance criteria and test cases.
   - Stop and ask the user if important requirements are missing or contradictory.

4. **Prepare an Implementation Plan**
   - Identify the required backend and frontend changes.
   - Follow the approved folder structure and module responsibilities.
   - Present the plan before implementing.

5. **Implement the Feature**
   - Follow the approved implementation plan.
   - Use the confirmed project technology stack:
     - Backend: Node.js, NestJS, and TypeScript.
     - Frontend: Angular and TypeScript.
     - Validation: Zod.
     - Database: PostgreSQL.
     - ORM: Prisma.

6. **Run Tests and Verify**
   - Use Vitest for automated tests.
   - Verify the implementation against the acceptance criteria.
   - Check relevant business rules and clinic data isolation.
   - Do not use Jest.

7. **Report the Results**
   - Summarize the implemented changes.
   - Report actual test results.
   - Identify failures, blockers, or incomplete work.
   - Update `STATUS.md` and `EVIDENCE.md` when required.

## Important Rules

- Never invent facts, requirements, or undocumented business rules.
- Never silently resolve conflicts between project documents.
- Ask the user when clarification or an explicit decision is needed.
- Do not change approved specifications or architecture without permission.
- Do not implement features outside the documented scope.
- Never claim that tests passed unless they were actually executed successfully.