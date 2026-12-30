# Start from a template or copy a workflow

Use a ready-made example to get started, move a workflow with a JSON file, or
duplicate a workflow in the same workspace.

## Start from an example

1. Open **Workflows** and choose **New workflow**.
2. Under **Or start from an example**, choose **Say hello: your first run**.
   This example opens a draft that needs no external connection.
3. For an example that opens **Start from an example**, review the steps and
   fill in the requested settings. If you choose **Check an endpoint and notify
   Slack**, use an endpoint and a Slack connection you can test with. Review
   which steps can call services.
4. Open the new draft in **Build**. Inspect how steps are linked, then test and
   publish when ready.

For a small order-processing example, you can start with the greeting workflow,
replace its sample message with `Order PX-1042 received for Sam`, and publish a
separate workflow under your own name.

## Move a workflow with a JSON file

1. In **Workflows**, open the source workflow's menu and choose **Export saved
   draft…**. To pick a published version, open **Versions**, select it, and
   open its **More for v1** menu, then choose **Export v1**. The menu and
   action use the version number you selected.
2. In **Export workflow**, review the saved graph, including literal values and
   expressions. Select **I reviewed this exact graph, including configuration and
   expressions, and understand that private values may remain in the download.**
   Choose **Download workflow JSON**.
3. In the destination workspace, open **Workflows**, choose **Import
   workflow…**, and use **Choose file** to select the exported JSON.
4. Enter a **New workflow name** and choose **Preview import**. Review the
   compatibility check and choose destination connections for any required
   slots. Choose **Import unpublished draft**, then open the workflow and check
   its setup before publishing.

> [!CAUTION]
> Export files exclude saved credentials and workspace connection
> references. Values you typed directly into configuration, expressions, labels,
> or notes can still be in the file. Review the graph before sharing it.

## Duplicate a workflow in the same workspace

1. Open the workflow's menu in **Workflows** and choose **Duplicate workflow…**.
   For a published version, open its menu in **Versions**, such as **More for v1**, and choose **Duplicate v1**.
2. Review the source, enter a **Copy name**, and choose **Duplicate workflow**.
3. Open the new draft. It uses the source's connection references and starts
   with empty run history. Changes you make to the copy's steps are saved to
   that copy.

You need permission to create workflows to import or duplicate one.

## Choose what to use

| Task                                               | Use                  |
| -------------------------------------------------- | -------------------- |
| Learn from existing step settings and links        | A ready-made example |
| Move the saved graph to another workspace          | Export and import    |
| Try changes to a workflow in its current workspace | Duplicate            |

The export and duplicate actions use the last saved draft or the published
version you selected. Canvas notes travel with the graph. Run history, saved run
values, and pins stay with their source. A workflow JSON import accepts up to 2
MiB. When compatibility checks flag a step or connection, read the listed issue
and make sure the destination workspace has the required step and connection
available.

## Next

- [Build your first workflow](getting-started.md)
- [Test a draft](testing.md)
- [Set up workflow connections](connections.md)
