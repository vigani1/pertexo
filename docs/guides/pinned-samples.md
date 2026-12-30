# Use a pinned sample instead of calling a step

Save sample JSON on a step so you can test the rest of a draft with known data
and skip that step's external call.

## Pin sample output

1. Select the step and open **Test**. Choose **Paste JSON…**.
2. Paste sample output shaped like the real step's result. For example, a step
   that finds an order could return:

   ```json
   {
     "orderId": "PX-1042",
     "customer": "Sam",
     "inStock": true
   }
   ```

3. Choose **Pin output**. The canvas marks the step **Pinned**. In a test it
   returns the sample without evaluating that step's input mappings or calling
   its service.
4. Use **Test workflow** to follow the result through the draft. Unpinned steps
   can still call services and change real data. Published runs always execute
   their configured steps.

| Where to get a sample     | What to choose                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| JSON you wrote or copied  | In the step's **Test** tab, choose **Paste JSON…**.                                                                                   |
| A real single-step test   | After the test succeeds, choose **Pin test output…**.                                                                                 |
| A completed workflow test | In **Test history**, open the successful step result and choose **Pin output…**.                                                      |
| A retained published run  | In the step's **Runs** tab, choose **Pin output…** on a successful result. Select the particular iteration if the step ran in a loop. |

To pass a pinned result to the next single-step test, test the pinned step,
select the following step, and turn on **Use the output from testing …**.
Mappings that read that preceding step can use the sample. **Check setup** still
validates actual settings.

## Pin a result that selects a branch

For a step that chooses one branch, include `selectedPort` in the sample. A
**Condition** that should take its true branch uses `{"selectedPort":"true"}`.
For **Approval**, include the decision data your later steps read and set
`selectedPort` to `approved` or `rejected`. When **Continue on Timed out** is
enabled, **Approval** can also select `timed_out`, and **Request input** needs
`out` for a submitted form or `timed_out` for a timeout.

For **Parallel**, use a `branchIds` list with each configured branch ID in
order. Add the required fields before using an older or copied sample that
lacks them.

## Review a changed or expired pin

If you change a step's type, version, settings, mappings, connection reference,
or enabled state, you may see **Pin needs review**. Moving or renaming a step
leaves its pin usable. Review the sample and choose **Confirm for this setup**,
replace it, or choose **Remove pin**. A stale or expired pin blocks the test.
If the pin expired, paste a fresh sample or remove the pin. Without a pin,
steps that can run in a test execute for real.

If saving a pin was interrupted, choose **Retry the same pin**. If someone else
changed the pin, review the conflict before retrying. The editor keeps your
pasted JSON.

## Limits and visibility

| Item       | Limit                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------ |
| One sample | Inline JSON up to 256 KiB, depth 64, and 10,000 members. File references and file-backed results cannot be pinned. |
| Workflow   | Up to 200 pins.                                                                                                    |
| Workspace  | Up to 1,000 pins and 16 MiB of sample data, including the information that ties samples to their steps.            |
| Retention  | 30 days after saving or confirming a sample.                                                                       |

People who can read run data can see samples, and workflow editors can change
them. Use made-up values for sensitive data. Removing or replacing a pin leaves
existing test results as they were. Pins belong to this workflow's editor and
stay out of copies and export files.

## Next

- [Test your draft and compare cases](testing.md)
- [Read a file into workflow data](files.md)
- [Read a published run](runs.md)
