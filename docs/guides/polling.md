# Start runs when a feed or table changes

HTTP Polling checks a JSON feed, and Database Row checks a PostgreSQL table. Both can start a run when they find a new item.

## Check an HTTP feed for new orders

1. Add **HTTP Polling** as the trigger and open **Setup**. Enter the **Feed URL**, for example `https://orders.example.com/feed`. If the feed requires authentication, select an HTTP connection.
2. For a response shaped like `{"orders":[{"id":"PX-1042","customer":"Sam"}]}`, set **Items path** to `$.orders` and **Item key path** to `$.id`. If the response is an array, use `$` for **Items path**.
3. Set **Check every (minutes)** to 5. Connect the next step and map what it needs from the trigger's `item`, such as `$.item.id`.
4. Select **Publish** and open **Triggers**. After the first successful check, the trigger shows **Healthy**. Add a new order to the front of the feed and look for its run after the next check.

The first successful check records the items it finds and starts no runs. Each later check compares keys. Updating the customer name on an item with the same key usually leaves it treated as seen. Give every item a stable, nonempty string or finite number as its key, and list newer items first. If your feed uses pagination, Pertexo follows same-origin next links in the HTTP `Link` header. It can stop when every inspected item on a page was already seen.

## Check PostgreSQL for rows

1. Add **Database Row** as the trigger and select a PostgreSQL connection with read access to the table.
2. In **Setup**, enter **Schema** and **Table**, for example `public` and `orders`. Set **Key column** to a stable, non-null column with a unique index, such as `id`.
3. Pick an **Ordering column** to put the most recent rows first. Under **Watch for**, choose **New rows only** or **New and updated rows**. For **New rows only**, an increasing ID can work. For **New and updated rows**, use a value that advances on each change, such as a maintained `updated_at` column. Set **Check every (minutes)** and select **Publish**.
4. Check **Triggers** for **Healthy**. Insert an order after the first successful check. For **New and updated rows**, also try changing a row and advancing its ordering value. Each detected row is available under `item` on its run.

**New rows only** checks the row key. **New and updated rows** checks the combination of key and ordering value. Pertexo reads the current rows, so several edits between checks can appear as one. Deletes do not start runs.

## Limits

| Limit | Value |
| --- | --- |
| Time between checks | 1 to 43,200 minutes (30 days) |
| Items inspected per check | Up to 100 items or rows |
| HTTP pages per check | Up to 5 |
| Recent keys remembered | Up to 1,000 item keys, row keys or row revisions |

Choose an interval that keeps new items within the portion read each time. A burst can push items outside that portion before the next check. Publishing a new version starts a new first check. Pausing and resuming the same publication keeps the items already recorded.

## If checks fail or no run starts

- **Waiting for its first check** means there is no baseline yet. Wait for **Healthy** before adding your test item.
- **Check failed** shows a reason in **Triggers**. Check the JSON paths and keys for an HTTP feed. For a database, check access, column names, the unique index and whether the ordering column advances.
- An authentication failure pauses the workflow's triggers. Repeated failures can also pause them if automatic pause is enabled. Fix the source or connection, then choose **Resume triggers** from the pause banner or **Settings**.
- If the run queue is full or the workflow limit refuses the run, Pertexo tries a later check. Keep the item visible in the feed or table so that the trigger can find it again.

## Next

- [Set up connections](connections.md)
- [Receive events by webhook](webhooks.md)
- [Control overlapping runs](concurrency.md)
