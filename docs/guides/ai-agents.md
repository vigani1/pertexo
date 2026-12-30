# Give an AI agent tools

An Agent gives a model tools to look up data or take an action while working on a task.

## Look up an order

1. Set up an [AI connection](ai-models.md#connect-a-model) and use a model that supports tool calls. Create an **Orders** data table with a text key and a status. Add a row with key `PX-1042` and status `shipped`.
2. Add **Agent** after your trigger. In **Setup**, choose the **AI model connection** and fill in **Model identifier**. In **Tool setup**, choose **Find rows** as the **Agent tool**.
3. Fill in **Tool alias** with `find_order` and **Tool description** with “Look up an order by key and read its status.” Choose **Orders** under **Workspace table**.
4. In **Inputs**, choose **Add input** and select **Task**. Choose **Value**
   as the source and **Text** as the type. Enter “Tell Sam the status of order
   PX-1042.” **Input** can pass an object with order details separately.
5. Publish and start a run. Open the Agent step and look under **Agent activity**. A typical run shows a model turn, a **Find rows** call and another model turn. The Agent returns its final answer as `text`.

## Choose tools and approval rules

The model can ask to use one of the tools you add. Pertexo checks the proposed arguments before taking action. Use **Add tool** and give each tool a unique alias and a description that says when it should be used.

| **Agent tool** | What you set in the editor | What it can do |
| --- | --- | --- |
| **Find rows** | Workspace table | Read matching rows. |
| **Insert row** | Workspace table and **Write approval** | Add a row to that table. |
| **Send Slack message** | Slack connection, channel and **Write approval** | Post a message to the configured channel. |
| **Call workflow** | Published callable workflow in the same workspace and **Write approval** | Start a separate child run using the selected version and receive its declared result. |

For a tool that can make changes, set **Write approval** to **Require approval**. Fill in **Request title**, **Who can decide** and **Approval expiry**. Choose **Allow without approval** only when you want a valid model proposal to run without a person reviewing it.

For example, add **Insert row** to record a follow-up for Sam. When the model proposes the row, the run waits. Open **Agent activity** and review the proposed action before approving it. Approval applies to that call. If the reviewer rejects it or the request expires, the tool is skipped and the model receives that outcome on its next turn, if there is time and budget left. Canceling stops the Agent.

## See what happened

**Agent activity** shows model turns, proposed calls, approval decisions, tool attempts and linked child runs. Open an item to see the retained input, result or error, and the provider-reported token usage when available. The model receives the task, the optional input, tool descriptions and schemas, and the bounded results of earlier calls. Review what the tools can return before exposing a table or workflow to the model.

## Limits

| Limit per Agent execution | Value |
| --- | --- |
| Configured tools and tool calls | Up to 4 of each |
| Model turns and requests | Up to 5 turns and 8 requests including retries |
| Time | **Agent deadline** defaults to 2 minutes. Time waiting for a tool, child run or approval counts. Set the deadline longer than each approval expiry. The workflow's own deadline can cut it short. |
| Request, tool result and output per request | 24 KiB per model request, 8 KiB per tool result, 1,024 output tokens per model request |
| Total model budget | 128,000 input tokens, 8,192 output tokens and US$0.25 in estimated model cost |

Your installation needs a rate for the chosen model in the worker's `AGENT_MODEL_RATES` setting. The estimate uses those rates. Pertexo reserves budget before each request and keeps the reservation when the provider does not report complete usage, so it can reach a limit before the recorded token counts do.

## If a turn or tool fails

- A temporary model failure can retry that turn under the platform policy, up to three tries in total and within the deadline and remaining model budget. A retry counts as another model request. Earlier successful calls stay in place.
- Direct tools use their own safety rules and the platform retry defaults, up to three tries in total. **Find rows** can retry a temporary failure. **Insert row** can retry using the same write identity, so an already recorded write returns its saved result. **Send Slack message** can retry if Slack clearly did not post it, such as on a rate-limit response.
- A definite model or direct tool failure, after any applicable retries, fails the Agent. A callable child run that ends in a definite failure returns a safe failure code to the model, which can continue if the Agent has time and turns left.
- If the model proposes invalid tool arguments, the Agent fails before asking for approval or dispatching the tool. This failure stops the run even if the Agent has an **On failure** link.
- A direct tool or child run with an uncertain outcome stops the Agent and the run as **Outcome unknown**. Pertexo does not repeat the tool or ask the model to continue. Check the target first. A replay starts again and can repeat earlier effects.

## Next

- [Choose and connect a model](ai-models.md)
- [Ask for approval](approvals.md)
- [Look up rows in a data table](data-tables.md)
- [Understand step retries](step-retries.md)
