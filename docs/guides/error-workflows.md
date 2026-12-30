# Run a workflow when another fails

An error workflow starts after another run ends in an unhandled failure. It can open an incident or notify your team.

## Send an incident for a failed import

1. Create a workflow named Report import failure. Add **When a workflow fails** as its trigger, connect a step that records the incident and select **Publish**.
2. Open the source workflow, Import orders. Go to **Settings** and find **Error workflow**.
3. Under **When this workflow fails, run**, choose Report import failure and select **Save error workflow**. You need edit access to both workflows in the same workspace.
4. After a published Import orders run ends in an unhandled failure, open its run detail. When it shows **Error workflow started**, choose **Open error run** to see the incident workflow.

## Use the failure summary

The error workflow receives the source workflow and version, the run ID, status and link, the failed step when available and a short message from Pertexo. For example, map `$.workflow.name` into the incident title and `$.run.url` into its link. The link is relative to your Pertexo site. Normal access checks apply to whoever opens it.

| Input | Example use |
| --- | --- |
| `workflow.name` | Name the incident after Import orders. |
| `run.url` | Link to the failed run so an operator can inspect it. |
| `run.status` | Distinguish `failed`, `timed_out` and `outcome_unknown`. |
| `failedStep.name` and `failedStep.safeErrorCode` | Show where the run stopped and route known categories, such as authentication errors. Handle a missing step or classification. |
| `error.message` | Display the short platform message. |

The trigger summary leaves out the failed run's input, step results, credential values and provider messages. For more context, read the original run with the usual permissions.

## When it starts

A failed, timed-out or unknown-outcome run can start one error run. A successful **On failure** path handles the failure within the original run. If that path itself fails, the final failure can start the error workflow. A canceled run does not start one. The target publication is selected when the source run fails.

Errors in an error workflow do not start another error workflow. This protection also applies to its child calls, replays and recovery runs. For **Outcome unknown**, inspect the external service before retrying an operation that may already have taken effect.

## If the error workflow does not start

| What you see | What to check |
| --- | --- |
| The workflow is missing from **When this workflow fails, run** | Check that you can edit it, that it is in the same workspace and that it is published with **When a workflow fails**. |
| **Error workflow is waiting for queue capacity** | The workspace queue is full. Run detail shows the retry deadline, up to 15 minutes after the first capacity refusal. |
| **Error workflow did not start** | Read the reason on the original run. The target may be archived, unavailable, incompatible, or already at its concurrency limit with **Skip**. A full queue can also outlast the retry deadline. |

To remove the link between the workflows, select **Do not run another workflow** and choose **Save error workflow**.

## Next

- [Understand retries and unknown outcomes](step-retries.md)
- [Control overlapping runs](concurrency.md)
- [Set up notifications](notifications.md)
