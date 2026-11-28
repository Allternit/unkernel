# Upstream

This is Allternit's fork of https://github.com/pithings/unkernel.

- **Pinned:** commit 3b71fa5637821e8db851a5cd63a7899c9eefe0c3 (the published npm build; licence GPL-2.0-only per Eoj 11-27). Allternit builds use this pin only.
- **Check upstream by hand** (no scheduled sync): `gh api repos/pithings/unkernel/releases/latest --jq .tag_name` and `gh api repos/pithings/unkernel/compare/<pin>...HEAD --jq .ahead_by`.
- **Move the pin:** test the new commit in the matching plan step, then update this file and the build script in the same PR.
- Plan: AllternitOS PLAN-colibri-unkernel.md (11-27).
