
---
name: spec-review
description: Review feature specifications for completeness, clarity, consistency, and testability. Use when reviewing a new or updated specification before approval, or checking its consistency with related project requirements and architecture decisions.
---

# Spec Review

## Purpose

Review feature specifications to identify missing requirements, ambiguous rules, contradictions, and incomplete acceptance criteria before the specification is approved.

## When to Use

Use this Skill when:
- Reviewing a newly created feature specification before approval.
- Reviewing an updated specification after requirement changes.
- Checking consistency between related specifications, ADRs, and project architecture.
- Verifying that acceptance criteria are clear and testable.

## Brain Files to Read

Read only the files relevant to the target specification:

1. **`CLAUDE.md`** — Always read first. Use it as the primary entry point to understand project instructions and locate relevant Brain files.
2. **Target Feature Specification (`specs/`)** — Always read the complete specification being reviewed. Treat it as the main document under review, not as an automatically approved source.
3. **Related Specifications (`specs/`)** — Read specifications that share requirements, entities, business rules, or workflows with the target feature.
4. **Related ADRs, Architecture, and Other Brain Files** — Read only when referenced by the target specification or when `CLAUDE.md` indicates they are relevant.
5. **Related Test Documents (`tests/`)** — Read existing test cases when available to check whether acceptance criteria are testable and whether documented test coverage is consistent with the specification.


## Execution Steps

1. **Identify the Target Specification**
   - Identify the specification file and its current status.
   - Understand its feature scope, dependencies, and related documents.
   - Do not assume the specification is approved.

2. **Understand the Project Context**
   - Follow the navigation instructions in `CLAUDE.md` to locate relevant Brain files.
   - Identify applicable project rules, related specifications, and approved decisions.
   - Use the target specification as the main document under review.

3. **Review Requirements and Business Rules**
   - Check whether the feature scope and out-of-scope items are clearly defined.
   - Review required and optional fields, validation rules, business rules, and status transitions.
   - Identify missing information, ambiguous wording, conflicting requirements, and unsupported assumptions.
   - Check whether error messages and their references are clearly defined where applicable.

4. **Review Acceptance Criteria**
   - Verify that each acceptance criterion is clear, specific, and testable.
   - Check that acceptance criteria cover the documented business rules and important scenarios.
   - Identify missing positive, negative, boundary, and edge-case scenarios where applicable.
   - Verify that referenced rule IDs and message IDs exist and match the specification.

5. **Check Consistency**
   - Compare the specification with relevant ADRs, related specifications, and architecture decisions.
   - Identify conflicting rules, duplicated definitions, inconsistent terminology, or scope overlap.

6. **Report Review Findings**
   - Classify findings as:
     - **Critical:** Blocks approval because of missing or contradictory requirements.
     - **Important:** May cause incorrect implementation or incomplete testing.
     - **Minor:** Clarity, wording, formatting, or documentation improvements.
   - For each finding, explain the issue, its impact, and a suggested clarification when possible.
   - List open questions that require a user decision.
   - Distinguish confirmed requirements from assumptions and unresolved decisions.

7. **Wait for Approval Before Making Changes**
   - Present the review findings and proposed changes to the user.
   - Do not modify the specification or other Brain files without explicit user approval.
   - After approval, apply only the approved changes and verify the updated specification.

## Important Rules

- Review the target specification against relevant project sources; do not treat an unapproved specification as an authoritative source of approved requirements.
- Never invent business rules, requirements, or technical decisions.
- Never silently resolve contradictions between documents.
- Treat approved ADRs and specifications as authoritative for their respective decisions.
- Do not assume that a requirement is approved simply because it appears in a document.
- Do not approve a specification on behalf of the user.
- Do not change the feature scope or introduce new requirements during review.
- Do not claim an issue is resolved until the relevant document has been updated and verified.

## Reporting

After reviewing a specification, report:
- The specification file path and its current status.
- A summary of the review findings grouped by severity.
- Any missing information, contradictions, or open questions.
- Whether any acceptance criteria or test scenarios are incomplete.
- A clear recommendation on whether the specification is ready for user approval, or requires further clarification.
- Any changes made, if explicitly approved by the user.
