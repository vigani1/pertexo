# Find, inspect, and recover a run

Use **Runs** to see how a published workflow executed, inspect its data, stop
active work, or decide how to try again.

## Find a run and read its steps

1. Open **Runs** in your workspace. Filter by workflow, status, or time. If the
   workflow saved an order ID, choose **Any run value**, enter `orderId` and
   `PX-1042`, then choose **Find runs**.
2. Open a matching run. Check its status, trigger, timestamps, and version in
   the run header.
3. In **Timeline**, select a step to see its inputs, outputs, and available
   attempts. A step can have several attempts if it retried. A loop can have
   separate results for each item.
4. Open **Diagram** to see the version the run used, **Events** to see recorded
   events, or **Input & output** to inspect the run's data. **Saved run
   values** appears above the tabs if the workflow recorded any.

Test runs are in **Test history** in the editor.

## Read the run status

| Status              | What it tells you                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Queued**          | The run is waiting for execution capacity.                                                                         |
| **Running**         | The workflow is executing.                                                                                         |
| **Waiting**         | The run is waiting for an event, timer, or another part of the workflow to finish.                                 |
| **Succeeded**       | The run finished successfully. A run that handled a step failure may show how many failures it handled.            |
| **Failed**          | An error stopped the run. Select the failed step for details.                                                      |
| **Stopping…**       | A stop request was recorded while the run was active.                                                              |
| **Canceled**        | The run stopped after a cancellation request.                                                                      |
| **Timed out**       | The run ran out of time.                                                                                           |
| **Outcome unknown** | A step may have affected another service before Pertexo could confirm the result. Check there before repeating it. |

## Stop a run or start another

Workspace owners, admins and operators can cancel or replay runs they can access.

| Action                   | What to expect                                                                                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cancel run**           | Confirm the request for a queued, running, or waiting run. Cancellation cannot undo effects that already happened.                                                                                                                                 |
| **Replay**               | Starts a new run from the beginning. If a newer version is available, **Version to run** defaults to it. Choose the original version to repeat that version. Review **Replay input (JSON)** and choose **Replay run**. Form replays use the captured response as-is. |
| **Retry from this step** | Starts a new run on the original version from the failed step, using the retained results of the earlier steps. Review the proposed retry and confirm.                                                                                             |

For example, if the stock lookup succeeded but sending order `PX-1042` to the
warehouse ended as **Outcome unknown**, check whether the warehouse received the
order. A replay repeats the stock lookup and may resend the order. If the
warehouse has no order and recovery is available, **Retry from this step** keeps
the earlier lookup result.

Retry from a step requires a failed or unknown-outcome run with enough retained
data to verify a single path to the failure. Loops, joins, Wait, Call workflow,
failure links, and stored files can make it unavailable. To use edits you just
published, choose a new run or replay on the new version.

## Keep a copy before data expires

| Data                                                  | How long Pertexo keeps it |
| ----------------------------------------------------- | ------------------------- |
| Run input, output, step details, and saved run values | 30 days                   |
| Run summary, including status and timing              | 90 days                   |
| Draft test details                                    | Seven days                |

For inline JSON, use the **Copy** action on the value you need. For a retained
file, select the step or run data that contains it and choose **Download** on
the file card. A file download checks your current access and whether the file
is still available. Once details expire, the run summary can remain visible
without its earlier data.

## Next

- [See how step retries work](step-retries.md)
- [Find runs by saved values](run-values.md)
- [Work with files](files.md)
