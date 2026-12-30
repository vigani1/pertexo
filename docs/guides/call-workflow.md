# Call another workflow

A Call workflow step runs a published workflow in the same workspace and waits for its result. Use it to share steps across workflows.

## Return an order ID to a caller

1. Create a workflow called Order reference with one **Manual start**. In the
   editor menu, open **Contract** and turn on **Declare a callable contract**.
2. In **Accepted input**, choose **Object**, then **Add property**. Name the
   property `orderId`, choose **String** and select **Required**. In
   **Returned value**, choose **String**.
   Set **Result source** to **Run input** and **Result path** to `$.orderId`.
   Choose **Apply contract**, then **Publish**.
3. In another workflow, link **Manual start** to **Call workflow**. In **Setup**,
   choose Order reference under **Child workflow** and select its
   **Published version**.
4. In **Inputs**, map `input` from **Run input** at `$`. Choose **Publish**,
   then **Run with input…**. Enter `{"orderId":"PX-1042"}` and choose
   **Start published version**. The Call workflow step returns the JSON
   string `"PX-1042"`. A later step can map it with **Step output** at `$`.

**Test workflow** requires a pinned sample for Call workflow. Use a published
run to check the call itself.

## Decide what to pass and return

A callable contract describes the accepted JSON and the returned JSON. Use the
call's `input` mapping to pass a whole value. Within the child workflow that
value is its run input. The caller continues when the child completes and
returns the declared result.

| Choice | How it works |
| --- | --- |
| Accepted input | Declare the value type. For objects, declare each property and whether it is required. Extra fields and mismatched types fail validation. |
| **Result source** | Choose a value from the child's run input or from a step output. The dialog also offers a literal, workspace variable or expression. |
| **Published version** | A call uses the exact version selected in **Setup**. To adopt a newer version, select it and publish the caller again. |
| Workspace variables | The child uses the same captured values as the caller. |

For a workflow that calculates an order total, set **Result source** to
**Step output**, choose the calculation under **Result step**, and enter its
output path under **Result path**. Choose a step whose output is available on
every successful route, then run the caller with inputs that take different
branches.

## Limits

| Rule | What it means |
| --- | --- |
| Same workspace | Select a visible published version with a callable contract. |
| Entry step | The called workflow has one enabled Manual or Webhook entry. |
| Calls can nest | A workflow cannot call itself or any workflow already above it in the call chain, even by selecting a different version. |
| 5,000 expanded step invocations | Publication counts the worst-case work across the caller and called workflows, including repeated calls inside loops. |
| Active-run capacity | Children share the caller's active-run slot. Inside **For each**, raising **Items at a time** does not make the children run together. |

## If a call fails

- **The workflow or version is missing from Setup.** Check access and publish a
  version with a callable contract before selecting it.
- **The input or result is invalid.** Check the object's property names and
  each value's type. Also check that the step supplying the result ran. The
  contract does not convert values or fill in missing fields.
- **The child run failed.** The call reports the child outcome instead of a
  result. Open the caller's run details and follow the link to the child run
  to see which step failed. To handle a failure inside the child, attach an
  **On failure** link to an eligible action in the child.

## Next

- [Choose which path a run takes](branches.md)
- [Process a list with For each](for-each.md)
- [Reuse workspace variables](variables.md)
