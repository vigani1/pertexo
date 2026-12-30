# Process a list with For each

For each repeats the same steps for every item in a list and collects the results in input order.

## Calculate a total for each order

1. Link **Manual start** to **For each**. In **Setup**, set **Maximum items**
   to 2 and **Items at a time** to 1. In **Inputs**, map `items` from
   **Run input** at `$.orders`.
2. In the For each step's **Setup**, choose **Add step to body** and add
   **Set fields**.
   In **Inputs**, use **Add input** to create `total`. Choose **Expression**
   and enter `loop.item.price * loop.item.quantity`.
3. After **For each**, add **Set fields** and create an input named `totals`.
   Map it from **Step output**, choose **For each**, and enter `$.results`.
4. Use **Test workflow** with the data below. The last **Set fields** returns
   `{"totals":[{"total":25},{"total":8}]}`.

```json
{
  "orders": [
    {"id":"PX-1042","price":12.5,"quantity":2},
    {"id":"PX-1043","price":8,"quantity":1}
  ]
}
```

## Map values in and out of a loop

| Source | What you get |
| --- | --- |
| **This item** → **Whole item** | The value for this pass. In an expression use `loop.item`. |
| **This item** → **Position (0, 1, 2…)** | The item's position starting from zero. In an expression use `loop.ordinal`. |
| **Run input** | The original input to the workflow. Nested loops still see that input, and loop values come from the nearest loop. |
| Loop **Step output** | `$.items` is the original list, `$.iterationCount` is the count, and `$.results` contains the output of the last body step for each item. A pass that skips that step contributes null. |

Links inside the body set the order of its steps. The path after **For each**
continues once all iterations finish. Raising **Items at a time** lets more
iterations proceed together, subject to available worker and workspace capacity.
Children started by **Call workflow** still share the caller's active-run slot
and run serially.

## Batch larger lists

Use **Batch items** before **For each** when the body can process several
records in one operation. Set **Items per batch** to 100 and map `$.batches`
to the loop's `items` input. For 250 order IDs, the body runs three times
with batch sizes 100, 100 and 50. Map **Whole item** to the bulk API's list
input. The API's own batch and rate limits still apply.

## Work with file pages

With **Read file**, choose **Output pages**, then map `$.pages` into an outer
**For each**. Inside the loop, add another **Read file**, map **Whole item**
to **File**, choose **JSON**, and use **Inline data**. Use the resulting list
in **Filter items**, **Summarize items**, or an inner **For each**. A page may
hold fewer than 1,000 records when records are wide. [Read more about file pages](files.md#work-with-larger-data-as-explicit-pages).

## Limits

| Limit | What to count |
| --- | --- |
| 4,998 items in one list | **Maximum items** can set a lower ceiling. JSON size and structure can reduce what fits. |
| 5,000 loop iterations per run | Count inner iterations for every outer item. |
| 5,000 expanded step invocations per run | Count triggers, controls, repeated body steps and called workflows. Publication checks the declared maximum work, including both branches. |
| 200 concurrent expanded invocations | Nested **Items at a time** settings multiply the possible work in progress. Other steps also count. |

A run reserves the whole list's iteration budget before starting that loop.
Completed iterations still count. For example, **Manual start** and **For each**
with one body step can fit 4,998 invocations of that body step. Adding **Stop run**
leaves room for 4,997.

## If the loop is too large

- If publication flags the possible work, lower **Maximum items**, use batches
  that the body can process together, or split the source across runs.
- If publication flags concurrency, lower **Items at a time** on the outer or
  inner loop.
- If the next step cannot read the loop output, return less from the last body
  step. The workflow must keep the original list and collect the results.
  File pages keep the source bytes in files and still use the same run budgets.

## Next

- [Prepare and batch lists](data-transforms.md#batching-work-for-for-each)
- [Read and create files](files.md)
- [Call another workflow](call-workflow.md)
