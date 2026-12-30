# Test a step or a workflow

Draft tests let you try one step or a whole workflow before you publish. Save cases to compare results with your expectations.

## Test the whole draft

You need edit access to the workflow.

1. Open **Test and run actions** in the editor and choose **Test workflow**.
   Pertexo saves and prepares the draft.
2. In **Test input (JSON)**, enter `{"orderId":"PX-1042","customer":"Sam"}`. You
   can choose **Load Order PX-1042** from **Input cases** after saving that
   example. If the trigger has a pin, choose **Use trigger’s pinned sample** to
   load it. Use `{}` if your workflow needs no input.
3. Review any steps that can change external data. If you want those calls to
   happen, turn on **I understand this test runs for real**. Otherwise stop and
   [pin a sample](pinned-samples.md) on the relevant step.
4. Choose **Start test**. Watch progress on the canvas, or open **Test history**
   and inspect the step results. You can choose **Cancel test** while it is
   active.

The test uses the saved draft and pins from when it started. Later edits can
hide that test's progress from the canvas. Its results remain available in
**Test history**.

## Try one step

Select the step and open **Test**. Choose **Check setup** to validate its
settings, or **Run test** when available to see its output. Supply the input
the step needs and review any request to confirm real effects. If you tested a
step wired directly into this one, **Use the output from testing …** lets you
feed that result to mappings that read it. Mappings from other steps still need
their own source.

A step test makes one try. Use **Test workflow** to see a step's retry policy in
action.

## Save cases and compare results

1. In **Test workflow**, find **Input cases** and choose **New input case**.
   Give it a **Case name**, such as `Order PX-1042`, and put the order in **Case
   input (JSON)**.
2. Set **Expected outcome** to **Succeeds** or **Fails**. Choose **Add value
   check** to compare data. For example, if your **Set fields** step outputs the
   order ID, select that step under **Output** (listed as `core.set` with an
   ID), enter `$.orderId` under **JSON path**, choose **Equals** under **Compare**, and enter `"PX-1042"` in
   **Expected value (JSON)**. Choose **Save input case**.
3. Open **Test and run actions**, choose **Run all tests**, review the cases and
   any external effects, then choose **Start suite**.
4. In **Test history**, open **Suites**. Choose **Report** to compare expected
   and actual values for a case, or **View test** to inspect its steps.

| Choice                             | How it compares                                                                                                       |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Equals**                         | Matches the complete JSON value. Arrays must have the same elements in the same order.                                |
| **Contains**                       | Looks for a case-sensitive substring, a matching array element, or matching properties in an object.                  |
| **Final output (declared result)** | Checks the workflow's declared result. Pick the step that produces the value if your workflow has no declared result. |

A missing path, a step that didn't run, or output stored as a file fails a value
check. If a loop runs a step repeatedly, check a downstream summary instead. A
timeout or unknown outcome is an error even when the case expects a failure.

## Limits and things to check

| Item                   | Limit or behavior                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Draft test             | Up to five minutes including queue time, or the draft's shorter limit. One active test per person per workflow.                |
| Saved cases            | Up to 50 per workflow and 200 per workspace. Each input fits within 64 KiB. Inputs and expectations share 4 MiB per workspace. |
| Value checks           | Up to 20 per case, 4 KiB per expected value and 16 KiB of expectations per case.                                               |
| Suite                  | Runs cases in order against the same saved draft, pins, and workspace variables. It has a five-hour budget.                    |
| Test and suite history | Kept for seven days in the editor.                                                                                             |

- A timer-based **Wait** finishes immediately in a draft test. A callback wait
  still needs a callback. Pin **Approval**, **Request input**, and **Call
  workflow** to test the steps after them. A test fails if it reaches one of
  those steps without a pin. **Respond to webhook** validates its response
  without answering a live caller.
- **Cancel suite** stops the current test and skips the remaining cases. Review
  any effects the tests already made in external services.
- The publish dialog can warn about failed or out-of-date suite results. You can
  still publish if you have permission.

## Next

- [Replace step output with a pinned sample](pinned-samples.md)
- [Understand step retries](step-retries.md)
- [Read published run history](runs.md)
