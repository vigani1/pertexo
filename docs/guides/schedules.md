# Start a workflow on a schedule

A Schedule trigger starts recurring work at local clock times or after a fixed interval, such as a warehouse report every weekday.

## Run every weekday at 9 AM

1. Add **Schedule** as the trigger. Select it and open **Setup**.
2. Under **Runs**, choose **Weekdays at a time**. Set **At** to 9 AM and choose **Europe/Budapest** under **Timezone**.
3. Check **Next runs if published now**. Connect the trigger to the steps you want to run, such as fetching orders ready to ship.
4. Select **Publish**. Open **Triggers** and expand **Runs** on the Schedule row to see **Next runs**. After a scheduled time passes, check **Recent runs of this schedule** for the outcome and any run link.

The trigger output includes `scheduledAt`, the time the run was due. For example, a run for the morning warehouse report can start late and still use the intended report time.

## Choose how often it runs

| **Runs** | Use it for |
| --- | --- |
| **Every N minutes or hours** | Fixed elapsed intervals, such as every 15 minutes. The interval is a whole number of minutes from 1 to 43,200 (30 days). |
| **Daily at a time** | The same local time every day. |
| **Weekdays at a time** | Monday through Friday at a local time. |
| **Weekly on chosen days** | Specific days of the week at a local time. |
| **Custom cron rule** | A rule such as `0 9 * * 1-5`, which means 9 AM on weekdays. |

A cron rule has five fields in this order: minute, hour, day of month, month and day of week. Separate them with single spaces. Use `*` for either day field when setting the other. Seconds and the special tokens `H`, `?`, `#` and `L` are unavailable. Pick a named region such as **Europe/Budapest** for a local clock rule.

## Clock changes and missed runs

A fixed interval counts elapsed time. A local clock rule behaves differently when daylight saving changes the clock. If the clock jumps past the configured time, the run is due at the first moment after the gap. If the time happens twice, the run is due once, at the first occurrence.

| **If runs are missed** | What happens |
| --- | --- |
| **Run the latest** (default) | Pertexo takes the most recent time that is due and tries to start one run. Earlier missed times are passed over. |
| **Skip them** | Pertexo still tries to start the most recent due run if it is within the on-time window, five minutes by default. A later observation records it as skipped. |

For example, if Pertexo comes back at 11 AM after missing several 15-minute slots, **Run the latest** catches up at most one slot. Use the schedule history to see the recorded outcome.

## When runs overlap

Each occurrence can start a separate run. To keep runs from overlapping, open the workflow's **Settings**, find **Runs at once** and set **Limit** to 1. With **Queue**, later accepted runs wait. With **Skip**, a busy occurrence is recorded as skipped and the schedule moves on. This choice is independent of **If runs are missed**.

If you see **Not scheduled yet**, choose **Use this schedule** or edit the suggested rule, then publish. If a published schedule has stopped, check its switch in **Triggers**. To resume a paused workflow, use **Resume triggers** in **Settings**.

## Next

- [Control how many runs can start](concurrency.md)
- [Check a feed or database on a timer](polling.md)
