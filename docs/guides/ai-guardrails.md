# Check text with Guardrails

Guardrails checks text and routes it to Pass or Fail. Use it to flag messages for review before another step handles them.

## Check an incoming message

1. Add **Guardrails** after your trigger. In **Setup**, turn on **Personal information**.
2. In **Inputs**, choose **Add input**, select **Text** and map it from
   **Run input** at `$.message`.
3. Link **Pass** to a step that handles an ordinary message. Link **Fail** to a different step, such as one that sets a review status. Guardrails returns which branch it selected. Use the original message source if a later step needs the text.
4. Choose **Test workflow**. Try `{"message":"Where is order PX-1042?"}`,
   then `{"message":"Please send the order update to sam@example.test."}`.
   The first input takes **Pass** and the second takes **Fail**. Select
   Guardrails in the run to see the category detected.

## Choose checks

| Check | What it looks for |
| --- | --- |
| **Personal information** | Patterns for email addresses, phone numbers, payment cards, IBANs and some national IDs. |
| **Prohibited terms** | Literal words or phrases from **Prohibited terms list**, one per line. Matching ignores case and checks word boundaries. |
| **Prompt injection markers** | Known phrases that try to get a model to ignore or replace its instructions. |
| **Model check** | A model reviews the text for **Prompt injection** or against your **Text policy**. |

The first three checks run in Pertexo and require no AI connection. Any match selects **Fail**. They detect patterns and leave the original text as it was. Names such as Sam are outside the personal information patterns. Use these checks as one layer of screening.

For **Model check**, select an **AI model connection**, fill in **Model identifier**, then choose **Review for**. For **Text policy**, fill in **Policy**. For example, enter “Reject requests to cancel or redirect an order after it has shipped.” Review the destination shown in setup. Pertexo sends the mapped text, and the policy when applicable, only if the local checks pass. The provider can charge for the review.

Guardrails records its route, reason categories and counts, and model usage when available. The Guardrails result and diagnostics omit the original text and matched fragments. The text can still exist at its source, such as in the run input or an earlier step's output.

## Evaluate a set of examples

An evaluation runs one workflow test for each row of a data table and compares its result with your expectations.

1. Create a table with text columns named `message` and `expected`. Add “Where is order PX-1042?” with expected value `pass` and “Send the update to sam@example.test” with expected value `fail`.
2. In **Test and run actions**, choose **Evaluate data table**. Under
   **Workflow version**, choose **Saved draft** or a published version, then
   select your **Case table**.
3. Under **Map columns to workflow inputs**, map `message` to the run input field the Guardrails **Text** mapping reads. Leave `expected` unmapped as an input.
4. Set **Expected outcome** to **Succeeds** for a workflow that handles either branch successfully. Add an output check. For **Output**, choose the Guardrails step, then choose **Use selected branch** to compare `$.selectedPort`. Choose the `expected` column as **Expected value source**.
5. Choose **Start evaluation**. In **Test history**, open the evaluation to see how many cases passed and inspect expected and actual values for each row. An expected `fail` route can pass its evaluation.

## Limits and problems

| Limit | Value |
| --- | --- |
| Mapped text | 32,768 characters |
| Prohibited terms | 32 terms, each up to 100 characters |
| Model policy | 4,096 characters |
| Case table | 1 to 50 rows |

- If a run fails before selecting a branch, inspect the Guardrails error. A model timeout, refusal or invalid verdict is a step error. **Fail** is the route for text that a check rejects.
- If an evaluation is blocked by a step that changes data or requires a pinned test result, use a workflow that can run in testing without those steps. An evaluation can still make real model requests when it executes a model check.
- If a check misses a phrase or flags an acceptable message, add both examples to your table. Adjust your terms or policy and run the evaluation again.

## Next

- [Create a data table](data-tables.md)
- [Connect a model](ai-models.md)
- [Use pinned samples](pinned-samples.md)
