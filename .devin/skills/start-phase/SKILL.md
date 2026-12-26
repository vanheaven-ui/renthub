# Start Phase

Start a new improvement phase based on the PLAN.md.

## Usage

Invoke this skill when beginning a new phase from the improvement plan.

## Parameters

- `phase_number`: The phase number (e.g., "01", "02")
- `phase_name`: The phase name (e.g., "security-foundations")

## Process

1. Read `doc/PROGRESS.md` to check current status
2. Read the relevant phase section in `doc/PLAN.md`
3. Review the phase goals, tasks, and acceptance criteria
4. Check if dependencies from previous phases are met
5. Confirm with user before starting implementation

## Output

Report:
- Current phase status
- Phase summary
- Tasks breakdown
- Estimated hours
- Dependencies
- Request for user approval
