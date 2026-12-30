# Query or write to PostgreSQL

The Database step reads and writes rows in PostgreSQL. Use it to look up or update records in a database your Pertexo server can reach.

## Run a query

1. As an owner or admin, open **Connections**, select **Add connection**, then
   **PostgreSQL**. Enter **Host**, **Port**, **Database**, **User** and **Password**.
   Set **TLS mode** for your server. Enable **Read-only connection** if the
   workflow only needs queries that read data.
2. Select **Continue**, enter a **Connection name** such as `Warehouse reporting`,
   and select **Save and test**. Run **Test connection** and check for a pass.
3. Add **Database** to a workflow. In **Setup**, choose `Warehouse reporting` as
   the **PostgreSQL connection**. Under **Database operation**, choose
   **Run query** and enter your statement in **SQL**.
   For a first test with any database, use `select 1 as value`.
4. Open **Test**, tick **I understand this test runs for real** and choose
   **Run test**. Look for `items` containing `{"value": 1}` and a `rowCount` of
   `1`.

If your database has an `orders` table with `order_id` and `status` columns,
use a parameter to look up order PX-1042:

```sql
select order_id, status
from public.orders
where order_id = $1
```

In **Inputs**, select **Add input** and map `parameters` to the array `["PX-1042"]`. PostgreSQL binds
`$1` to the first value, `$2` to the second, and so on. Keep incoming values in `parameters`. Table and column names belong in the SQL itself. The query
accepts one SQL statement.

## Choose TLS and write access

| **TLS mode** | What it does |
| --- | --- |
| **Require** | Encrypts the connection without verifying the server’s certificate. This is the default. |
| **Verify full** | Encrypts the connection and verifies the certificate and host name. Supply **CA certificate (optional)** if the server uses a private certificate authority. |
| **Disable** | Sends traffic without TLS. This works only on a private network your operator allows. |

The database host must be reachable from Pertexo. If you use a private
address, ask your operator to allow its network.

**Read-only connection** starts the operation in a PostgreSQL read-only
transaction. Use a database user with only the grants the workflow needs.
Leave this setting off when the step must change rows.

## Write rows

For the row operations, set **Schema** and **Table**, then map `rows` in **Inputs** to an array of objects with the table’s exact column names, such as
`[{"order_id":"PX-1042","status":"packed"}]`.

| Operation | What to set |
| --- | --- |
| **Insert rows** | Supply the columns and values to insert. |
| **Update rows** | Set **Key column** to a non-null column with a unique index. Include its value and the fields to change in each input row. |
| **Upsert rows** | Enter **Conflict columns**, one per line, matching a unique constraint. Include those columns in every input row. New rows are inserted. To update a matching row, include the columns to change. |

The step returns `items` and `rowCount`. The built-in row operations return
the affected rows. One database transaction covers the operation.

## Limits

| Setting or input | Limit |
| --- | --- |
| **Port** | Defaults to 5432 |
| **Timeout** | Defaults to 10 seconds, up to 60 seconds |
| **Row limit** | Defaults to 100 returned rows, up to 1,000 |
| Returned result | 128 KiB |
| `parameters` | Up to 1,000 values |
| `rows` for a built-in write operation | 1 to 100 input rows |

A result over the row or byte limit fails. Add a narrower filter, select fewer
columns or limit the result in SQL.

## When a query fails

- If a connection test fails, check the host, port, TLS mode, database name and
  login. A passing test confirms access to the server. Table privileges are
  checked when the workflow runs.
- If PostgreSQL refuses a write as read-only, check **Read-only connection**
  and the database user’s permissions.
- If the run shows **Outcome unknown**, the connection may have dropped
  while PostgreSQL was committing. Look up PX-1042 or the affected rows in
  the database before retrying. Pertexo can retry some temporary failures
  where it knows the operation did not commit.

## Next

- [Set up a connection](connections.md)
- [Handle a failed step](step-retries.md)
- [Use values from earlier steps](run-values.md)
