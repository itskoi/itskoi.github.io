# Spec Delta

## REMOVED Requirements

### Requirement: v2 page
**Reason**: v2 replaces v1 at `/pomo/`, so "v1 untouched" no longer holds.
**Migration**: See "Page at /pomo/".

## ADDED Requirements

### Requirement: Page at /pomo/
The system SHALL serve Koidoro v2 at `/pomo/`, and SHALL redirect `/pomo` to it. There SHALL be no separate `/koidorov2/` page.

#### Scenario: Opening v2
- **WHEN** the user opens `/pomo/`
- **THEN** the Koidoro v2 timer and garden are shown

#### Scenario: Missing trailing slash
- **WHEN** the user opens `/pomo`
- **THEN** they are redirected to `/pomo/`

## MODIFIED Requirements

### Requirement: Shared timer
The v2 timer SHALL offer the same session kinds, start, abandon, finish, alerts, settings and to-dos as v1 did, and SHALL read and write the same saved timer state, settings and to-dos v1 used.

#### Scenario: Session started in v1
- **GIVEN** a Work session was started by v1 and saved
- **WHEN** the user opens `/pomo/`
- **THEN** the same session is shown running with the same time left

#### Scenario: Finishing a session in v2
- **WHEN** a Work session finishes on `/pomo/`
- **THEN** the end alert plays and the saved state records a fully grown tree, exactly as v1 would
