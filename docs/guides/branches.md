# Choose which path a run takes

Route a run based on its data, run several paths together, or handle a step that failed.

## Route an order

1. Add **Manual start**, then link it to **Condition**.
2. In the Condition's **Inputs**, choose **Add input**, name the field
   `condition` and map it from **Run input** at `$.paid`. Use a true or false
   value.
3. Link **true** and **false** to separate **Set fields** steps. On each step,
   choose **Add input** in **Inputs**. Name the field `status`, choose **Value**
   as the source and **Text** as the type. Enter `ready` on the **true** path
   and `awaiting payment` on the **false** path.
4. Use **Test workflow** with the input below. Inspect the steps after
   Condition. The True path returns `{"status":"ready"}`.

```json
{"orderId":"PX-1042","paid":true}
```

## Choose a branch step

| Step | When to use it | What comes out |
| --- | --- | --- |
| **Condition** | Choose between two paths with a true or false value. | `selectedPort` is `true` or `false` as text. |
| **Switch** | Choose a path by matching a value, such as an order's shipping method. | `selectedPort` identifies the matching case or **Default**. |
| **Parallel** | Start several paths, such as separate stock and shipping checks. | Each configured branch can start, subject to the step's concurrency and available capacity. |
| **Merge** | Continue from several branches of one **Parallel** step. | `branches` holds the selected branch outputs by ID, and `selectedBranchIds` lists those IDs. |
| **Stop run** | End a path and finish the run with a result. | The fields you map in **Inputs** become the step's output. |

### Match several cases

For shipping methods, add **Switch**. Map the `value` input to
`$.shippingMethod`. In **Setup**, use the existing case and **Add case**
to make two cases. Set **Kind** to **Text** and enter `pickup` and `courier`
in **Equals**. Link each case to its own steps. Link **Default**
to handle the other values. Matching keeps types distinct, so the text
`"1"` and the number `1` are different cases.

In **Condition** → **Setup**, you can also use **Add rule** to compare a value
with another value or switch to **Expression** for a calculation.

### Run paths together and collect the results

Add **Parallel** and connect each of its outputs to the first step on the
corresponding branch. To continue together, add **Merge**, select that
**Parallel** step in **Setup**, and link the end of each branch to the Merge.
Merge waits for every branch to settle. Its policy determines whether to keep
every output that reached it, keep one, or require and keep a specified number.
When more outputs arrive than needed, it selects by branch ID. Inspect
**Merge** output to see what is available to map.

### Follow a failure link

On the step that might fail, open **Setup**, find **On failure**, and choose
**Follow failure link**. Select an available handler or choose
**Add handler step…**. For example, send a message when an order lookup fails.
In the first handler's **Inputs**, use **Insert data** → **Source failure** to
read a field such as `safeErrorCode`. The handler runs after the final automatic attempt.
Requested stops and unknown outcomes follow their own rules.

## Limits

| Setting | Limit |
| --- | --- |
| **Switch** cases | 1 to 16, plus **Default**. Values are text, numbers, booleans or null. Text is limited to 1,024 characters. |
| **Parallel** branches | 2 to 16. Concurrency can be as low as 1 and cannot exceed the number of branches. |
| Failure paths | An eligible top-level step can start a separate path. The handler can use action steps, **Condition** and a final **Stop run**. |

## If the run takes an unexpected path

- If **Condition** rejects a value, check its type. Use JSON `true` or `false`,
  or an expression such as `runInput.total > 100`.
- If **Switch** takes **Default**, check the incoming value's type and spelling
  against the cases.
- If a handler cannot read a failed step's output, select the safe failure
  fields in **Insert data**. Those fields are available on the failure link.

## Next

- [Prepare data in a workflow](data-transforms.md)
- [When a step fails](step-retries.md)
- [Run another workflow when one fails](error-workflows.md)
