# Reuse workspace variables

Workspace variables hold shared values, such as a currency or rate, that several workflows can read.

## Set a default currency

1. As a workspace owner or admin, open **Settings**, then **Variables**.
   Choose **Add variable**.
2. Enter `CURRENCY` in **Name**, choose **Text** in **Type**, and enter `EUR` in
   **Value**. Choose **Save variables**.
3. In a workflow, link **Manual start** to **Set fields**. Open **Inputs**,
   choose **Add input**, and name the field `currency`.
4. Below the inputs, open **Insert data** and choose `$vars.CURRENCY` under
   **Workspace variables**. Use **Test workflow**. The Set fields output contains
   `{"currency":"EUR"}`.

Every workspace member can read variables. Use **Connections** for credentials.
Mapped variables can appear in run data or requests your workflow sends.

## Choose how to read a value

| Choice | Example |
| --- | --- |
| Map a variable directly | **Insert data** → **Workspace variables** inserts the typed value. A number stays a number. |
| Compute a value in **Expression** | `runInput.amount * $vars.EXCHANGE_RATE` multiplies an order amount by a rate. |
| Use an optional value in **Expression** | `$lookup($vars, "CURRENCY") ?? "EUR"` gives a fallback when the name is absent. |

Direct references and expressions such as `$vars.CURRENCY` require the name to
exist. Use a mapping to insert the value. Typing `$vars.CURRENCY` into a literal
text field stores those characters as text.

## Which values does a run use?

A new run captures the current variable set when Pertexo accepts it. Queued runs,
retries, waits and child workflows keep the values from that run. **Replay**
and **Retry from this step** reuse the source run's values. Start a new run to use
an updated set. A workflow started by **When a workflow fails** captures a fresh
set at its own start.

Step previews capture the current set when accepted. Run details show the
captured values. Once the historical set expires, a replay that needs it is
refused.

## Limits

| Setting | Limit |
| --- | --- |
| Names | Up to 64 characters. Start with an uppercase letter, then use uppercase letters, digits or underscores. |
| Values | Text, finite numbers or true/false. Empty text, zero and false are valid. |
| Variables | 100 names, 4,096 characters per text value, 32 KiB for the complete set. |
| Optional descriptions | 500 characters each, 16 KiB for the complete set of descriptions. |

## Before removing a variable

On the **Variables** page, open **More actions** for the variable and choose
**Find references** to find uses in drafts and current publications you can
see. Wait for **Check complete**. A dynamic
lookup may use any variable, so inspect expressions that read the whole set.
If an expression could not be checked, open its draft and review it before
removing the name.

Removing a variable leaves saved mappings in place. Update and republish
workflows that need the name, or recreate the name. If **Publish** reports a
missing variable, add it in **Variables** or change the mapping. Imported
workflows resolve their mappings against variables in the destination workspace.

## Next

- [Prepare data in a workflow](data-transforms.md)
- [Store credentials in connections](connections.md)
- [Call another workflow](call-workflow.md)
