# CLAUDE.md

@AGENTS.md
@docs/DESIGN.md

For redesigning anything outside the painting, start with [docs/PATH.md](docs/PATH.md) (Jack's word, 2026-12-17). It
says how the work runs (a director session, one round session per object, a ledger of verdicts) and where it overrides
Site 90.

For the Site 90 handoff, start with [docs/SITE-90.md](docs/SITE-90.md). It contains the agreed A9 starting point,
the About layout study, the first implementation task and the review checkpoints.

The rules live in `AGENTS.md` (shared with Codex and other tools); do not copy them here. Add only what is specific to
Claude Code below.

- `.claude/launch.json` defines the `site` (dev, 3006) and `site-build` (QA build, 3106) preview servers.
- Run Jack's preview in a Terminal tab so it outlives the turn.
