## MODIFIED Requirements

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
