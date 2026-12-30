# Generate, extract and route text with AI

AI steps generate text, extract fields from a message or route a request based on what it says.

## Connect a model

1. In **Connections**, choose **Add connection**, then **AI**.
2. Choose an **Endpoint**, enter its **API key** and fill in **API base URL** if needed. Enter the base up to the version path, such as `/v1`.
3. Choose **Continue**, enter a **Connection name**, then choose **Save and test**. A passing **Test connection** means Pertexo could read the endpoint's model list. Test your chosen model in a step as well.

| Endpoint | Default API base URL | What the endpoint must accept |
| --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Chat Completions with a bearer API key |
| **OpenRouter** | `https://openrouter.ai/api/v1` | Chat Completions with a bearer API key |
| **Anthropic** | `https://api.anthropic.com/v1` | Messages with an Anthropic API key |
| **Ollama** or **vLLM** | Enter your own base URL | OpenAI-compatible Chat Completions with a bearer API key on the request |

You can override the cloud base URLs too. Pertexo adds `/models` for the connection test and `/chat/completions` or `/messages` for inference. A private endpoint must be reachable from Pertexo and allowed by your installation's outbound network rules.

Model support varies by endpoint and mode. Structured requests use JSON object mode on **OpenAI**, **Ollama** and **vLLM**, a forced tool response on **Anthropic**, and JSON instructions in the prompt on **OpenRouter**. Use an endpoint and model that accept the request format for your chosen mode.

## Generate your first answer

1. Add **AI Model** after a trigger. In **Setup**, choose the **AI model connection**, enter the **Model identifier** from your provider and set **Mode** to **Generate text**.
2. In **Inputs**, map **Prompt** to a value from the run or enter a fixed prompt. Try “Write a one-sentence update to Sam. Order PX-1042 shipped today.”
3. Open **Test**, tick **I understand this test runs for real** and choose
   **Run test**. In **Test result**, look for a response with a `text` field.
   A later step can read it at `$.text`.

## Extract fields from text

Switch **Mode** to **Extract structured data** and enter an **Output schema**. A schema describes the keys and types the model has to return. For “Sam asks about order PX-1042,” use:

```json
{
  "type": "object",
  "properties": {
    "order": { "type": "string" },
    "customer": { "type": "string" }
  },
  "required": ["order", "customer"],
  "additionalProperties": false
}
```

Ask the model to extract those fields. In the result, look for `data.order` and `data.customer`. Pertexo checks the returned JSON against your schema. If the answer fails validation, Pertexo asks the model to correct it once within the same attempt and timeout. The step fails if the correction still fails validation. Schema validation checks the shape of the answer. Check the extracted facts before using them to make changes.

## Route a message with Classify

1. Add **Classify**. In **Setup**, choose an **AI model connection** and enter the **Model identifier**.
2. In **Categories**, choose **Add category** and fill in **Category name** and **Description** for each category. For example, use “Shipping” for delivery dates and tracking, and “Billing” for payments and refunds.
3. In **Inputs**, map **Text** to the incoming message. Link a step from each category you want to handle and from **Other** for text that fits none.
4. Use **Test workflow** to check the branches. For “Where is order PX-1042?” expect the **Shipping** path to run. The model chooses one route. A provider error fails the step instead of selecting **Other**.

## Usage and limits

Open the step in the run to see **Model**, **Input tokens** and **Output tokens**. A token is a unit of text the provider counts. Missing counts show as **Unknown**. Pertexo reports the usage the provider returns, including both calls when an answer is repaired. Check your provider for charges. Tests, repairs, retries and replays can each send a request and incur charges.

| Setting or limit | Value |
| --- | --- |
| **Timeout** per attempt, including a repair | 30 seconds by default, up to 60 seconds |
| **Maximum output tokens** per request | 1,024 by default, up to 16,384 |
| Encoded request and response | 64 KiB request, 128 KiB response |
| **Output schema** | Object at the root, up to 8 KiB and 16 levels deep |
| **Categories** | 1 to 8, plus **Other**. Each name allows 80 characters and each description 1,024. |

## If a request fails

- If the model is unavailable, copy its exact identifier from the provider and check that the API key has access to it. An endpoint can pass the connection test and still reject a particular model or request mode.
- If the answer is cut off, raise **Maximum output tokens** or ask for less output. Models that count reasoning toward this limit can use much of it before returning an answer.
- If the schema is rejected, use `type`, `properties`, `required`, `additionalProperties`, `items` and `enum`. Leave out features such as `$ref` and `pattern`.
- If the provider is temporarily unavailable, review the attempt history. Pertexo can retry these model steps under the [step retry policy](step-retries.md).

## Next

- [Set up a connection](connections.md)
- [Check text with Guardrails](ai-guardrails.md)
- [Give an agent tools](ai-agents.md)
