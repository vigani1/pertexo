# Weft owner items

Status: implemented. These decisions supersede the stopped test-input and
webhook proposals in [Weft server data](weft-server-data.md).

## Scope and rules

1. Shared run-input cases belong to the workflow. Preserve every existing
   case in the upgrade, including its identity and input values. Draft tests
   and published runs validate against the graph they execute and explain
   when the case does not match its current inputs.
2. Trigger editors can regenerate a webhook address after confirming that the
   old address stops working immediately and callers must be updated. Store
   only the new hash, reveal the new address once with Copy, and audit the
   change. Check workspace access, the trigger revision and the request key.
   Authentication mode changes rotate the address through the same write,
   replace the signing secret without grace and retain the credential receipt.
3. Phone Home uses existing daily counts for runs started on the viewer's
   local day that now have a terminal status. The live row shows its current
   step when the viewer can read it.
4. Usage ranks workflows for the chart's selected range (preset or custom).
   Use one retention-bounded, indexable aggregate with run-history folder
   visibility and local calendar boundaries that account for DST.
5. Versions and the editor use the total from the same pure graph diff as
   the assistant. Count added, changed and removed steps and links.

Test the rules through the database, HTTP and browser boundaries. Verify
changed screens at the specified portrait and landscape sizes in both themes.
Stop any item that requires a new subsystem or an unfamiliar repository
pattern and record the reason.

## Kept decisions

- Tertiary ink stays #849094 for contrast on the raised surface. The design
  reference should use the same value. The source design files live outside
  the permitted worktree.
- Time formatting follows the viewer's locale. The board's 24-hour example
  illustrates one locale.
- The live run bar shows the current step and the done count. Parallel branches
  make a fixed total misleading.
- Exact step labels and next scheduled use for connections, business effects
  of a run, and an approval's global page position have too little value for
  the work they require.
