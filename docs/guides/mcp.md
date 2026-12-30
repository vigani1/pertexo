# Connect Pertexo to MCP tools

Expose a published workflow to an outside AI app, or use MCP Call Tool to call an outside tool from a Pertexo workflow.

MCP stands for Model Context Protocol. In either direction, a tool has a name, a description and an input schema that tells the caller what arguments to send.

## Let an outside app call a workflow

1. Build a workflow with one enabled **Manual start** step. In the editor, open **Contract** and select **Declare a callable contract**. Define **Accepted input** as an object and declare the **Returned value** and its source. Choose **Apply contract**, then **Publish**.
2. As a workspace owner or admin, open the workflow's **Settings** and find **MCP exposure**. Under **Use as a tool**, set **Tool name** and **Tool description**, then choose **Expose published version**. Copy the **MCP endpoint**.
3. In workspace **Settings** → **API tokens**, choose **Create token** and select **Invoke MCP tools**. Copy the token when it is shown. The token's owner needs access to the workflow and permission to start runs.
4. In your AI app, add a Streamable HTTP MCP server using the copied **MCP endpoint** and configure the token as a bearer credential. The app should discover the workflow tool. Call it with arguments that match the contract and look for a corresponding run in Pertexo.

For example, expose `lookup_order` with the description “Return shipping status by order number.” Give it a required text field called `order` and call it with `{"order":"PX-1042"}`. If the workflow finishes while the client is waiting, it receives the declared result.

### Get the result of a call

| Tool reply | What to do |
| --- | --- |
| `completed` | Read the workflow's returned value in `result`. |
| `pending` | Keep the returned `invocation` reference. Call `pertexo.invocation_status` with that reference and the same API token. |
| `failed` | Open Pertexo to check how the run ended. This reply also covers an unknown outcome. If a call was refused, review the arguments and your access. |

The endpoint uses MCP version `2025-11-25`. Calls use HTTP POST with JSON responses. The endpoint has no standalone event stream. A call waits up to five seconds. A client can request a shorter wait with `pertexo/waitMillis` in the call's `_meta`. Disconnecting stops the wait while an accepted run continues.

If your client resends tool calls, it can put a stable key in `_meta` as `pertexo/idempotencyKey`. Reuse that key with the same token, tool and arguments for the same request so Pertexo can recognize the repeat while it retains the original call record.

Publishing a new version makes the prior exposure unavailable. Review the new contract and choose **Expose published version** again. **Revoke exposure** removes the tool from discovery and blocks new calls. Both changes also make old invocation references unavailable through the status tool. You can still inspect the run in Pertexo with access to its history.

## Call an outside tool from Pertexo

1. Open **Connections**, choose **Add connection**, then **MCP**. Enter the server's **Streamable HTTP endpoint** and **Bearer token**. Choose **Continue**, enter a **Connection name** and choose **Save and test**. Select **Test connection** to check that Pertexo can list tools.
2. Add **MCP Call Tool** to your workflow. In **Setup**, select the **MCP connection**, pick a **Tool** and review its **Tool input schema**.
3. In **Inputs**, map arguments to the fields the tool requires. For a warehouse tool, map the order number from the trigger to `order`.
4. Use a test order or a read-only tool. Open **Test**, tick **I understand
   this test runs for real** and choose **Run test**. In the output, read
   `data` when `kind` is `structured`, or `text` when `kind` is `text`.
   The latter is an array of text blocks.

Pertexo checks the tool's current input schema against the one saved in the step before each call. If it changes, select the tool again, review the new schema, update the mappings and republish. If the server declares an output schema, Pertexo requires structured output that matches it.

## Limits and problems

| Limit | Value |
| --- | --- |
| Exposed tool name | 128 characters. Use letters, digits, periods, underscores and hyphens. |
| Exposed description | 1,024 characters |
| Arguments to an exposed workflow | Up to 256 KiB, subject to the workflow contract |
| Outbound tool discovery | Up to 8 pages and 100 tools |
| Outbound attempt | Up to 20 seconds, including setup and discovery |
| Outbound message sizes | 256 KiB request, 128 KiB response, up to 64 text content blocks |

- If the AI app cannot find a published workflow, check that exposure is current, the client is using the workspace endpoint, and the token owner can access the workflow. A webhook that exposes the full HTTP request or returns a workflow-controlled HTTP reply is ineligible.
- If **MCP Call Tool** cannot find the tool, check the endpoint and bearer token. Pertexo's outbound client needs a Streamable HTTP server supporting its protocol version and a supported object input schema.
- If the server reports a tool error, inspect the step failure. If Pertexo loses the response after sending the call, it can stop as **Outcome unknown**. Check the outside system before sending another request.

## Next

- [Create and manage API tokens](automation.md)
- [Declare a callable workflow](call-workflow.md)
- [Set up workflow connections](connections.md)
- [Handle an unknown step outcome](step-retries.md#when-the-outcome-is-unknown)
