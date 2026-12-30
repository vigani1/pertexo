# Check workspace usage and run trends

Usage shows how much room a workspace has for runs and files, and which
workflows have been busy or failing.

## Check capacity and recent runs

1. Open **Settings** → **Usage**. Under **Room left**, check simultaneous runs,
   queued runs, file storage and file count.
2. Under **Runs per day**, choose **7 days**, **30 days**, **90 days** or
   **Choose dates**. Custom dates stay inside the selected period. Open **Daily
   data** for exact counts.
3. Choose **Durations and failures by workflow** to see average and slowest
   elapsed times and which workflows ran or failed most often.

For example, if Cedar Dispatch has 16 of 20 active slots in use and today's red
bar grows, check **Daily data** and open **View failed runs** when available to
investigate orders such as PX-1042. The capacity total tells you how busy the
workspace is now. The chart shows what happened over the selected days.
**View failed runs** filters for the Failed status. Use **Runs** to look up
timed-out runs or those with an unknown outcome.

## Read the numbers

| Measure         | What it counts                                                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Active capacity | Running work and places already reserved for work about to start. Draft tests also use capacity.                                                               |
| Queue           | Runs waiting to start.                                                                                                                                         |
| File capacity   | Charged storage and retained file count.                                                                                                                       |
| Daily runs      | Retained run summaries grouped by the day each run was recorded. The browser's time zone sets day boundaries. Today is partial.                                |
| Failures        | Failed, timed-out and unknown-outcome runs. Canceled runs have their own outcome.                                                                              |
| Elapsed time    | Time from start to completion, including waits and excluding time in the queue before starting. Runs without a recorded start and finish have no elapsed time. |

Trends exclude tests. Child, replay and error-workflow runs each count as
separate runs. Retrying a step keeps it in the same run. Coordinated trigger
events use a separate count. A distinct event can contribute to both activity
and run totals if it starts a run.

Owners, admins and operators see an Inbox warning when observed usage reaches
80% of an active, queue, file-storage or file-count limit. Every limit has its
own warning. Another warning can appear after usage falls below the threshold
and crosses again. A brief spike between checks can be missed.

## Capacity an operator sets

These are API environment settings. The standard single-server deployment
uses the defaults below. If you supply an API environment separately, restart
the API after changing it. These settings apply to every workspace on the instance.

| Setting                        | Default | Scope                                                                                                                               |
| ------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `WORKSPACE_ACTIVE_RUN_LIMIT`   | 20      | Simultaneous runs per workspace. A run waiting only for a timer, a person or a callback usually frees its slot.                      |
| `WORKSPACE_QUEUED_RUN_LIMIT`   | 10,000  | Runs waiting to start per workspace.                                                                                                |
| `WORKSPACE_FILE_LIMIT`         | 10,000  | Retained file count per workspace.                                                                                                  |
| `WEBHOOK_ENDPOINT_BURST_LIMIT` | 600     | POST requests per minute to one webhook endpoint. Above the limit, senders get HTTP 429.                                            |
| `API_IN_FLIGHT_REQUEST_LIMIT`  | 128     | Concurrent requests per API process, with a maximum setting of 10,000. Above the limit, the API returns HTTP 503 and `Retry-After`. |

## Missing or stale data

Use the refresh button beside **Room left** or **Runs per day** if a snapshot is
stale. A snapshot reflects the measurement time. Another run can take the
available slot before your next run starts.

Trends use retained summaries, so details can expire while totals remain. Dates
before the workspace existed and deleted history have no totals to recover.
Selecting a shorter range on **Usage** does not carry that custom range to the
detailed trends page, which uses its own 30- or 90-day view.

## Next

- [Limit simultaneous workflow runs](concurrency.md)
- [Get capacity warnings in your Inbox](notifications.md)
- [Understand coordinated trigger events](event-coordination.md)
