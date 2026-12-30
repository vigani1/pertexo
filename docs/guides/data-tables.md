# Store rows in a workspace data table

Data tables store records inside a workspace. Use one to share order status or other lookup data across workflows.

## Create and look up an order

1. Open **Data tables** in the workspace menu and choose **New table**. Name
   it `Orders` and use **Add column** to define the fields below. Under
   **Unique key (optional)** choose `order_id`, then select **Create table**.
2. Open the table and choose **Add row**. Enter the example values and choose
   **Save row**. The row appears in the table.
3. In a workflow, link **Manual start** to **Find rows**. In **Setup**, select
   `Orders`. In **Inputs**, choose **Add input**, name the field `query` and
   choose **Value** as its source and **JSON** as its type. Paste the JSON
   below and use **Test workflow**.
   The output has one order in `$.rows` and its amount at
   `$.rows[0].values.amount`.

| Column | Type | Required | Example |
| --- | --- | --- | --- |
| `order_id` | Text | Yes | `PX-1042` |
| `amount` | Number | Yes | `24.5` |
| `paid` | True / false | No | `false` |

```json
{
  "filters": [{"column":"order_id","operator":"equals","value":"PX-1042"}],
  "limit": 1
}
```

Active members can read and export. Owners, admins and builders can manage table
data. Store credentials in **Connections**.

## Work with rows

| Step | What to map | What you get |
| --- | --- | --- |
| **Find rows** | `query` with optional filters, sort, limit and offset | `rows`, `affected` and `hasMore`. Each row has `id`, `revision` and `values`. |
| **Insert row** | `values` with all required columns | The new row in `rows`. |
| **Update rows** | `query` with a filter and `values` for the columns to change | Number changed in `affected`. Omitted column values stay as they were. |
| **Upsert by key** | `values` including the unique key | The inserted or updated row in `rows`. Include required columns when a new row may be created. |
| **Delete rows** | `query` with a filter | Number deleted in `affected`. |

Filters combine with AND. Match the value to the column's type. Use `equals`
or `not_equals` for exact comparisons, `contains` on text, and `greater_than`
or `less_than` on text, numbers or dates. `contains` ignores case for A–Z.
Sort, limit and offset apply to **Find rows**. **Update rows** and **Delete
rows** apply to all matching rows within the mutation limit.

> [!CAUTION]
> Table writes change shared data during tests too. A pinned sample supplies
> saved output without running the write.

## Import and export CSV

Choose **Import CSV** to upload or paste CSV. Use column names on the first
row and include every required column. A blank optional cell is empty.
Leading zeros are kept in text columns, and dates use `YYYY-MM-DD`. JSON
columns take valid JSON, quoted as a CSV cell when needed. A bad row or a
duplicate key rejects the entire import.

**Export all rows** and **Export filtered rows** download all rows in scope,
including rows past the visible page. Exports follow row creation order and
read current rows in batches. To get a consistent copy, avoid editing during
the download. Text that looks like a spreadsheet formula is exported with a
leading apostrophe.

## Change columns

Open **Edit columns** to add, rename or delete a column or change the unique
key. Column types are fixed. Adding a required column to a table with
existing rows needs a value for those rows. Future workflow writes still need
to supply the required value.

A rename keeps existing workflow field names working. If you want to adopt
the new name, choose **Use the new name** in step **Setup** and review later
mappings, expressions and Code. Test before publishing. Deleting a column also
deletes its cells. If a step uses that column, review **Setup** and **Inputs**
and republish. A new column with the same name has a new identity.

## Limits

| What | Default or fixed limit | Maximum through **Table limits** |
| --- | --- | --- |
| Tables per workspace | 20 | 100 |
| Columns per table | 20 | 50 |
| Rows per table | 10,000 | 100,000 |
| Cell data per workspace | 50 MiB | 1 GiB |
| One row or unique key | 64 KiB per row, 1 KiB per key | Fixed |
| One CSV import | 1,000 rows, 1 MiB for the request | Fixed |
| One workflow query | 10 filters. Find, Update and Delete can handle up to 1,000 rows. | Fixed |

The unique key must be a required text, number or date column. Every existing
key must be unique. Owners and admins can change table quotas.

## If a table step fails

- **Too many rows match:** narrow the filter. With **Find rows**, use a smaller
  limit and check `hasMore` before reading the next page. An oversized mutation
  changes no rows.
- **An edit conflicts:** refresh the rows, reopen the row and apply your edits
  to its current revision.
- **A table is missing after import:** create the table in the destination
  workspace, reselect it in **Setup**, and review **Inputs**. Workflow exports
  carry table references without copying table schemas or rows.

## Next

- [Filter and summarize lists](data-transforms.md)
- [Read and create CSV files](files.md)
- [Reuse workspace variables](variables.md)
