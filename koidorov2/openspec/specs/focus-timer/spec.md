# focus-timer Specification

## Purpose

Runs Koidoro's focus timer on the v2 page, shares its saved progress with v1, and shows the tree growing during Work.

## Requirements

### Requirement: Shared timer
The v2 timer SHALL offer the same session kinds, start, abandon, finish, alerts, settings and to-dos as v1 did, and SHALL read and write the same saved timer state, settings and to-dos v1 used.

#### Scenario: Session started in v1
- **GIVEN** a Work session was started by v1 and saved
- **WHEN** the user opens `/pomo/`
- **THEN** the same session is shown running with the same time left

#### Scenario: Finishing a session in v2
- **WHEN** a Work session finishes on `/pomo/`
- **THEN** the end alert plays and the saved state records a fully grown tree, exactly as v1 would

### Requirement: Picking a tree
Before a Work session the system SHALL offer only the timer trees (Phượng, Mai, Đào, Tre, Thông, Bằng lăng, Dừa and Đa) the user has unlocked, never a garden-only tree, preselecting the last tree picked if it is unlocked and Phượng otherwise.

#### Scenario: Locked trees not offered
- **GIVEN** a count of 5
- **WHEN** the user chooses a tree before Work
- **THEN** Phượng and Mai are offered and Đào and Tre are not

#### Scenario: Garden trees not offered
- **GIVEN** a count of 80
- **WHEN** the user chooses a tree before Work
- **THEN** exactly the eight timer trees are offered, and none of the eleven garden trees

### Requirement: Growing tree
During a Work session the system SHALL show the picked tree in 3D beside the timer, growing through four stages as the session runs. When the session ends nothing SHALL be added to the garden.

#### Scenario: Mid-session
- **WHEN** a Work session is half done
- **THEN** the tree beside the timer is shown at a middle stage, named with its stage

#### Scenario: Session ends
- **WHEN** a Work session finishes
- **THEN** the garden's contents are unchanged

### Requirement: Page at /pomo/
The system SHALL serve Koidoro v2 at `/pomo/`, and SHALL redirect `/pomo` to it. There SHALL be no separate `/koidorov2/` page.

#### Scenario: Opening v2
- **WHEN** the user opens `/pomo/`
- **THEN** the Koidoro v2 timer and garden are shown

#### Scenario: Missing trailing slash
- **WHEN** the user opens `/pomo`
- **THEN** they are redirected to `/pomo/`
