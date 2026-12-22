---
name: test-case-creation
description: Create or update traceable feature test case documents in `tests/` from approved feature specifications, ADRs, and architecture rules, and check test coverage against acceptance criteria. Use when creating test cases for a newly approved feature, updating test cases after an approved specification change, or checking test coverage against acceptance criteria.
---

# Test Case Creation

## Purpose

Generate and maintain structured, traceable acceptance test case documents in `tests/` that accurately reflect approved feature specifications, Architecture Decision Records (ADRs), and project architecture rules without inventing requirements or modifying source Brain files.

## When to Use

Use this Skill when:
- Creating test cases for a newly approved feature specification.
- Updating existing test cases after an approved specification change.
- Checking test case coverage against a specification's acceptance criteria.

## Brain Files to Read

Read **only** the files relevant to the target feature rather than loading the entire Brain unnecessarily:

1. **`CLAUDE.md`** — Always read first. Use it as the primary entry point to understand the project instructions and locate the relevant Brain files.
2. **Target Feature Specification (`specs/`)** — Always read the complete approved specification. It is the primary source of truth for feature requirements, business rules, validation rules, messages, and acceptance criteria.
3. **Related ADRs, Architecture, and Other Brain Files** — Read only when referenced by the target specification or when `CLAUDE.md` indicates they are relevant.
4. **Existing Test Documents (`tests/`)** — Read the relevant existing test documents to follow project conventions and avoid duplication. Use the target test file when updating or reviewing coverage.

## Execution Steps

1. **Identify the Target Feature and Verify Approval Status**
   - Determine the target feature, its specification in `specs/`, and its corresponding test file path (`tests/tests-<NNN>.md`).
   - Verify directly in the target specification file that its status is `approved`. If the specification is missing or not approved, stop and report the gap instead of proceeding.

2. **Extract Rules, Messages, and Acceptance Criteria**
   - Extract all relevant business rules (`R...`), data field constraints, validation rules, status transitions, and acceptance criteria (`AC...`).
   - Record the exact validation and status message codes (`M...`) and their verbatim wording from the approved specification.

3. **Review Existing Test Conventions**
   - Review `tests/tests-002.md` (and the existing target `tests/tests-<NNN>.md` if updating) to align with the project's table structure, ID numbering (`T1`, `T2`, ...), `Setup` / `Action` phrasing, and `Nasty Input` labeling.

4. **Design Test Cases Across Scenarios**
   - Identify positive (happy path), negative, boundary, edge, and `Nasty Input` cases where applicable.
   - Ensure every acceptance criterion (`AC...`) in the target specification is mapped to one or more concrete test cases.

5. **Cover Tenant Isolation and Error Handling When Relevant**
   - Include multi-tenant clinic isolation and cross-clinic rejection tests (as well as non-existent record ID checks) when relevant to the target feature's requirements. Do not force them into every test document if not applicable to the feature.
   - Cover error handling and exact error messages as defined by the specification.
   - Include form data preservation assertions only when explicitly required by the approved specification.

6. **Write Traceable Test Cases**
   - Before modifying an existing test case document, present the proposed changes and wait for user approval.
   - Populate the test document using exact inputs, explicit setup preconditions, concrete actions, and exact expected results/messages linked to each `AC` ID.
   - Keep `Actual` and `Pass/Fail` as `Not Run` until tests are actually executed.

7. **Review for Coverage and Consistency**
   - Review the completed document against the requirements in the Test Document Format and Important Rules sections.
   - Report any uncovered acceptance criteria, missing test scenarios, or unresolved issues.

## Test Document Format

Follow the established project test table format:

```markdown
# Test Cases — Feature Specification <NNN>: <Feature Name>

| ID | AC | Exact Input | Expected Result | Actual | Pass/Fail |
|---|---|---|---|---|---|
| **T1** | AC1 | **Setup:** ...<br>**Action:** ... | ... | Not Run | Not Run |
```

Formatting and content requirements:
- **Table Columns:** `ID | AC | Exact Input | Expected Result | Actual | Pass/Fail`
- **Minimum Test Cases:** Include at least **8** meaningful test cases, unless the project's established requirements specify otherwise. Do not create duplicate or unsupported test cases just to meet the minimum count. Test quality and meaningful coverage take priority over quantity.
- **Nasty Input Cases:** Include at least **2** `Nasty Input` cases where applicable, clearly labeled in `Exact Input` (e.g., `**Nasty Input — <Case Title>**`). If the approved specification does not provide enough information to derive these cases without assumptions, report the gap instead of inventing scenarios.
- **Execution Status:** Keep `Actual` and `Pass/Fail` as `Not Run` until tests are actually executed.
- **Exact Messages:** Use exact validation/status message codes (`M...`) and verbatim wording from the approved specification.
- **No Fabrication:** Do not invent test IDs, AC IDs, message codes, requirements, or expected results.

## Important Rules

- Never invent business rules, validation messages, or missing requirements.
- Never silently resolve contradictions between documents; stop and report any missing, ambiguous, or contradictory information.
- Do not modify `CLAUDE.md`, specifications, ADRs, or any other Brain files while creating or updating test cases.
- Never claim that tests passed unless they were actually executed and observed passing.

## Reporting

After creating, updating, or reviewing a test case document, report:
- The created or updated file path.
- A summary of the total number of test cases and the acceptance criteria (`AC...`) covered.
- Any missing information, contradictions, or unresolved questions discovered during the process.
- An explicit statement that the test cases have **not** been executed (unless they actually have been executed).
