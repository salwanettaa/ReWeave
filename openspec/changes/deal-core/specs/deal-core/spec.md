# Spec Delta

## Purpose

Provide a deterministic, privacy-aware deal core that records immutable terms versions and requires both companies to approve the same version before a deal is executed.

## ADDED Requirements

### Requirement: Deal economics are calculated deterministically
The system SHALL calculate material value, logistics cost, processing cost, buyer landed cost, optional buyer savings, and producer net benefit from validated numeric inputs without asking an AI model to calculate financial values.

#### Scenario: Calculate a valid deal snapshot
- **WHEN** a caller provides valid quantity, price, tariff, processing, and comparison inputs
- **THEN** the system returns the same rounded monetary snapshot for the same inputs

#### Scenario: Comparison cost is unavailable
- **WHEN** no comparable alternative unit cost is provided
- **THEN** buyer savings is null and the system still returns landed cost

#### Scenario: Reject invalid economic input
- **WHEN** a required numeric input is negative, non-finite, or otherwise invalid
- **THEN** the calculation fails with a typed validation error and returns no snapshot

### Requirement: Deal terms are versioned immutably
The system SHALL append a new monotonically increasing terms version when terms change and SHALL invalidate approvals attached to earlier versions.

#### Scenario: Create initial terms
- **WHEN** terms are submitted for a deal with no terms version
- **THEN** the system creates version 1 and places the deal in pending approval

#### Scenario: Revise terms after approval began
- **WHEN** new terms are submitted for a deal with existing terms or approvals
- **THEN** the system appends the next version and marks approvals for prior versions invalidated

#### Scenario: Terms cannot change after a terminal outcome
- **WHEN** terms are submitted for an executed or failed deal
- **THEN** the system rejects the change and leaves the deal unchanged

### Requirement: Execution requires dual approval for current terms
The system SHALL mark a deal executed only after the buyer and producer companies each approve the current terms version.

#### Scenario: Both companies approve current terms
- **WHEN** the buyer and producer approve the same current terms version
- **THEN** the deal becomes executed

#### Scenario: Only one company approves
- **WHEN** one company approves the current terms version and the other has not approved it
- **THEN** the deal remains pending approval

#### Scenario: A company rejects current terms
- **WHEN** either company rejects the current terms version
- **THEN** the deal becomes failed and cannot become executed for that version

#### Scenario: Approval targets an old or unrelated version
- **WHEN** an approval references a version other than the current terms version or a company outside the deal
- **THEN** the system rejects the approval and leaves deal state unchanged
