# Weft server data

The Weft screens use server facts from the current workspace. Keep the
existing role and workflow access rules at each read or write boundary.

1. **Webhook address.** If the existing address can be recovered safely,
   let trigger editors read and copy it and audit the read. Stop if the
   secret is stored only as a hash.
   **Stopped.** The address key is persisted only as a SHA-256 hash.
2. **Test inputs.** Let editors save and use shared Run-input cases before
   first publication. Use the existing case model and keep cases when the
   workflow is published.
   **Stopped.** Every existing case requires an immutable published version
   and checksum. A draft binding would require a new stored representation
   and first-publish semantics for checked manual starts.
3. **Runs.** Read one bounded date range of daily run and failure counts
   in the viewer's time zone. Show them in the day strip and calendar.
   Use the run summary retention period as the range limit. Count ordinary
   runs by creation day and use the same folder visibility as run history.
4. **Assistant.** Ask for a short explanation in the existing structured
   proposal response and show it above the draft changes. Keep the existing
   safety and redaction rules. Each corrected graph carries the explanation
   from the turn that produced it.
5. **AI step usage.** Show recorded tool call and token counts in step
   details and on the canvas. Use retained model attempt diagnostics and
   existing agent child invocation events. Keep usage under the session run
   read and the run detail retention policy.
6. **Draft author.** Show who saved the draft in Versions and the editor.
   Use the published-by membership and former-member rule. Resolve attribution
   on its own read so membership changes leave the draft's save validator
   stable.

For each completed slice, test the behavior at the core database, API and
web boundaries. Check workspace isolation and the existing permissions.
Record any stopped slice here.
