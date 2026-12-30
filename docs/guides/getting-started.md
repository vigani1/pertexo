# Build your first workflow

Start with an empty workspace and finish a manual run. You can try a ready-made
workflow or build one that prepares a sample order.

## Try the guided example

Sign in and open a workspace you can edit. If you need a local instance, start
with [Quickstart](quickstart.md).

1. On the workspace home, find **Getting started** and choose **Try the
   example**. The editor opens with **Your first run** above the canvas.
2. Choose **Publish v1** in the header, then **Publish v1** again in the
   confirmation. The header shows **Live v1**.
3. Open **Test and run actions** in the header, then choose **Run published
   version**. The published example starts with empty input and opens its run.
4. Wait for **Succeeded**. In **Timeline**, select **Set fields** to inspect its
   output. Look for `Hello from your first workflow` in `message` and `IT WORKS`
   in `shouted`.

The example uses steps that work entirely inside Pertexo. You can follow the
same publish and run sequence with a workflow you create yourself.

## Build an order workflow from scratch

1. Open **Workflows**, choose **New workflow**, and enter `Prepare order` for
   **Workflow name**. Choose **Create workflow**.
2. In the canvas toolbar, choose **Add a step** and select **Manual start**.
3. Open the trigger's step menu and choose **Add step after**, then select **Set
   fields**. This adds the step and connects it to the trigger.
4. Select **Set fields**. In **Inputs**, choose **Add input**, enter `orderId`
   in **Field**, and keep **Source** set to **Value**. Choose **Text** under
   **Type** and enter `PX-1042` in **Value**.
5. Wait for **Saved**, then choose **Publish v1** and confirm. Open **Test and
   run actions** and choose **Run published version** to start with empty input.
6. When the run shows **Succeeded**, select **Set fields** in **Timeline**. Its
   output contains `{"orderId":"PX-1042"}`.

## Change the workflow and run it again

Change **Value** to `PX-1043`. Saving updates the draft. Publish the
next version and run it to see the new order ID. Open the first run again to see
that it still shows the earlier version and order ID.

| If you see                           | What to do                                                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| The publish dialog lists issues      | Follow the issue to the named step. Check for a missing trigger, a disconnected step, or an invalid input. |
| The run starts but fails             | In **Timeline**, select the failed step and read its error before changing the draft.                      |

## Next

- [Understand drafts, versions, and runs](how-pertexo-works.md)
- [Test a draft before publishing](testing.md)
- [Find and read a run](runs.md)
