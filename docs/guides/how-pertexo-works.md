# How Pertexo works

See how the workflow you edit becomes a published version, how a trigger starts
a run, and what Pertexo does when work is interrupted.

## Follow one order through Pertexo

1. Open **Workflows** and follow the [first workflow guide](getting-started.md)
   to build `Prepare order`. Connect **Manual start** to **Set fields** and set
   `orderId` to `PX-1042`. Your changes are saved in the draft.
2. Choose **Publish v1** and confirm with **Publish v1**. Pertexo checks the
   saved draft and makes the first version available to run.
3. Choose **Run published version** from **Test and run actions**. When the run
   succeeds, select **Set fields** in **Timeline**. Its output contains
   `"orderId": "PX-1042"`.
4. Edit the order ID and publish again. Open the earlier run to see the version
   it started with and the output it produced.

## The pieces you work with

| Term       | What it means                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| Workflow   | The automation you build and keep using, such as preparing an order for fulfillment.                                 |
| Draft      | The editable copy. Save it as you work and use **Test workflow** to try a snapshot of it.                            |
| Version    | A saved publication of a workflow. A run keeps the version it started with.                                          |
| Trigger    | The start step. It defines what starts the workflow, such as a manual action, schedule, or incoming webhook.         |
| Step       | One action or decision. A link tells Pertexo what can run next. An input mapping tells a step where to get its data. |
| Run        | One execution with its own input, status, and history. A draft test uses a snapshot of the draft.                    |
| Attempt    | One try at a step. If a stock lookup fails temporarily and succeeds on a retry, its history shows two attempts.      |
| Connection | Saved credentials a step can use to reach another service.                                                           |
| Workspace  | The area that holds your workflows, members, connections, and runs. Access is managed per workspace.                 |

## What publishing changes

Publishing checks the current saved draft. If it passes, Pertexo makes the
published version available to its triggers. Edits you save afterward affect the
draft until you publish again. Existing runs stay with the version they started
on, even if they are still waiting for something to happen.

A version fixes the workflow definition. A step can still use a connection whose
credentials have been updated since publication. A draft test is a separate
execution you can inspect in **Test history**.

## What happens during a restart

Pertexo saves progress as the run goes. After a restart with its data available,
the worker can pick up from saved progress. A run waiting for a timer or another
event still waits for its configured condition, unless it has already become due
or reached its deadline.

If a step was in progress, Pertexo checks whether repeating the step could
duplicate an action. A read can be picked up again. If the warehouse might
already have received the request to ship order `PX-1042`, the run can stop as
**Outcome unknown**. Check for the order at the warehouse before choosing a
recovery action.

## Next

- [Build your first workflow](getting-started.md)
- [Read and recover a run](runs.md)
- [See when Pertexo retries a step](step-retries.md)
