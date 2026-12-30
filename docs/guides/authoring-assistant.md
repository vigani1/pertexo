# Ask AI to draft a workflow or explain a failure

Describe a workflow to get a draft you can review, or ask the assistant to explain a failed run using its recorded facts.

## Set up the assistant

A workspace owner or admin can enable the assistant. Add an [AI connection](ai-models.md#connect-a-model) first. In workspace **Settings**, find **AI assistant**. Choose the **AI connection**, fill in **Model identifier** and turn on **Assistant**. If you change the model or connection later, choose **Save assistant settings**. The workspace selection is used for both drafting and explanations.

## Turn a request into a draft

1. Open a workflow you can edit and choose **Ask the assistant** in the editor.
2. In **What should the workflow do?**, describe the trigger, steps and fields you want. For example, “Start manually. Use a Set fields step named Order summary. Copy the run input's order field, and set customer to Sam.” You can try the result later with an order such as PX-1042.
3. Check the connection, destination and model shown in the panel. Choose **Send to model**.
4. Review the proposed changes on the canvas and in **Assistant**. Check the steps, links, mappings and any issues listed for a step. Choose **Apply to draft** when you want those changes. This saves the proposal to the draft. Finish any missing setup, then use **Test workflow** and publish when ready.

You can discard the proposal or describe a different change. Each request starts from the current draft. The assistant does not carry a conversation forward. If someone saves a newer revision while you are reviewing, the older proposal cannot be applied over it. Recheck the draft and ask again.

## Explain a failed run

1. Open a run whose status is **Failed**, then choose **Explain failed run**.
2. Review the destination and what the model will receive. Choose **Send to model**.
3. Read **Run explanation**. If it includes step buttons, select one to see that step's recorded details. Use those details to check the explanation before changing the workflow or replaying the run. The explanation can show **Estimated cost** when the provider reports complete usage and the installation has rates for the model.

For example, the run that handles Sam's order may show an authentication failure at the step that checks shipping. The assistant can point you to that step and suggest what the error code indicates. The run record is where you can confirm what failed.

## What the model receives

| Request | Sent to the configured model |
| --- | --- |
| Draft a workflow | Your request, the draft's steps, links and settings as filtered for the assistant, visible input mappings and relevant catalog definitions describing available steps. Protected settings and connection references appear as placeholders. Canvas notes and the callable contract are omitted. |
| Explain a failed run | Workflow version, run status, trigger type, failure code, failed step, and a recent list of step IDs, labels, types and statuses. Run input, step inputs and outputs, and credentials are omitted. |

Visible draft settings, mappings and step labels can contain values you typed. Leave secrets and private customer details out of requests and labels. Pertexo applies validated proposals only when you accept them. Fill in credentials and protected fields in the editor yourself. A model explanation can be incomplete or wrong.

## Limits and problems

| Limit | Value |
| --- | --- |
| Draft request | 4,000 characters |
| Draft proposal | Up to 90 seconds to generate |
| Failed-run explanation | Up to 12 seconds, with facts from up to 20 recent step records |

- If the assistant is unavailable, ask a workspace owner or admin to check the **AI assistant** setting and selected connection.
- If the request is too large or times out, ask for a smaller change. A draft request must fit along with the workflow and relevant step definitions.
- If the proposal needs a protected setting or an unsupported change, edit that part in the workflow editor. Applying a proposal does not publish it or start a run.

## Next

- [Choose an AI endpoint](ai-models.md)
- [Build and publish a workflow](getting-started.md)
- [Inspect runs and step values](run-values.md)
