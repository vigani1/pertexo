# Find runs by order ID or another saved value

Use **Save run values** to record an order ID, customer ID, or invoice number
that you can search for later in **Runs**.

## Save an order ID and find its run

1. Add a **Save run values** step after the step that receives or prepares your
   order.
2. Select it, open **Setup**, and choose **Add run value**. Enter `orderId` in
   **Key** and `PX-1042` in **Value**. Use **Insert data** to take the ID from
   your order data when you connect a real source.
3. Publish the workflow and run it. In the run's details, open **Saved run
   values** to see and copy `orderId` and its value.
4. Open **Runs** and choose **Any run value**. Enter `orderId` in **Name** and
   `PX-1042` in **Value**, then choose **Find runs**. The list shows runs with
   that exact saved pair that also match your other filters.

## Choose where the value comes from

Use **Insert data** for run input, an earlier step's output, or a workspace
variable. You can also use an expression, for example to turn a numeric invoice
number into text. If an earlier step already prepares a whole object of key and
value pairs, map it to the `values` input in **Inputs**.

Save only business identifiers that people who can read the run are allowed to
see. Use [connections](connections.md) for credentials. Pertexo redacts
recognizable credentials, but arbitrary secret text under a business key could
still be visible.

## Limits and retention

| Item                 | Limit                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Key                  | Up to 50 characters. Start with a letter or digit. Use ASCII letters, digits, underscores, dots, and hyphens.            |
| Value                | Text up to 255 characters. Empty text is allowed.                                                                        |
| Distinct keys        | Up to 10 per run, shared by all steps and loop iterations. A write that would exceed the limit saves none of that write. |
| Published run values | Available with run details for 30 days.                                                                                  |
| Draft test values    | Available with the test for seven days.                                                                                  |

Saving the same key again replaces its value. If several steps write `orderId`,
the last saved value is the one the filter finds. A replay records its own
values as it runs. A run created by **Retry from this step** starts with the
retained source values and can update them.

## If the run doesn't appear

Check the key and value for differences in capitals or spaces. Check the
workflow, status, and time filters too. A test belongs in editor history, and a
pinned **Save run values** step returns its sample without recording new values.
Once run details expire, their saved values also disappear from search.

## Next

- [Find and read a run](runs.md)
- [Use pinned samples](pinned-samples.md)
- [Use workspace variables](variables.md)
