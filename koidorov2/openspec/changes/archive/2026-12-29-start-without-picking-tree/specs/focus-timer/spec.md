## ADDED Requirements

### Requirement: A tree for each session
Starting a Work session SHALL NOT ask for a tree. The system SHALL grow a random one of the timer trees (Phượng, Mai, Đào, Tre, Thông, Bằng lăng, Dừa and Đa) the user has unlocked, never a garden-only tree, and SHALL keep that tree until the session ends.

#### Scenario: Straight to Start
- **WHEN** the user opens the page and presses Start Work
- **THEN** the session runs, with no tree choice shown before it

#### Scenario: Locked trees never grow
- **GIVEN** a count of 5
- **WHEN** the user starts Work
- **THEN** Phượng or Mai grows, and never Đào or Tre

#### Scenario: Garden trees never grow
- **GIVEN** a count of 80
- **WHEN** the user starts Work
- **THEN** one of the eight timer trees grows, and never one of the eleven garden trees

#### Scenario: Reload mid-session
- **GIVEN** a running Work session
- **WHEN** the page is reloaded
- **THEN** the same tree is still growing

## MODIFIED Requirements

### Requirement: Growing tree
During a Work session the system SHALL show the session's tree in 3D beside the timer, growing through four stages as the session runs. When the session ends nothing SHALL be added to the garden.

#### Scenario: Mid-session
- **WHEN** a Work session is half done
- **THEN** the tree beside the timer is shown at a middle stage, named with its stage

#### Scenario: Session ends
- **WHEN** a Work session finishes
- **THEN** the garden's contents are unchanged

## REMOVED Requirements

### Requirement: Picking a tree
**Reason**: Choosing a tree was a step between opening the timer and focusing.
**Migration**: None. Each Work session grows a random unlocked timer tree; saved state is unchanged.
