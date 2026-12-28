# Spec Delta

## MODIFIED Requirements

### Requirement: Dev unlock-all
On the development server only, opening the page with `?unlock=all` SHALL treat every brush as unlocked for that visit. It SHALL NOT raise or save the remembered count, SHALL NOT show an unlock dialog or New marks, and SHALL have no effect in a production build.

#### Scenario: Dev server
- **GIVEN** the dev server and a count of 0
- **WHEN** the user opens `/pomo/?unlock=all`
- **THEN** every brush can be picked, and after reloading without the parameter only the count-0 brushes are unlocked

#### Scenario: Production build
- **GIVEN** the production build and a count of 0
- **WHEN** the user opens `/pomo/?unlock=all`
- **THEN** only the count-0 brushes are unlocked
