# Transform data with JavaScript or Python

A Code step runs JavaScript or Python for calculations and data transformations that need custom logic.

## Calculate an order total

1. Link **Manual start** to **Code**. In **Setup**, choose **JavaScript**
   under **Language**.
2. Paste the JavaScript below into the editor. In **Inputs**, use **Add input**
   three times: `orderId` from **Run input** at `$.orderId`, `price` at
   `$.price` and `quantity` at `$.quantity`.
3. Use **Test workflow** with `{"orderId":"PX-1042","price":12.5,"quantity":2}`.
   Open the Code step's output. It contains `{"orderId":"PX-1042","total":25}`.

```js
return { orderId: input.orderId, total: input.price * input.quantity };
```

To do the same in Python, choose **Python** under **Language**, confirm with
**Switch language**, then replace the source. The editor keeps your existing
code until you replace it.

```python
return {"orderId": input["orderId"], "total": input["price"] * input["quantity"]}
```

## What your code can use

| | JavaScript | Python |
| --- | --- | --- |
| Source | Body of an async function. Use `return` for the result. | Body of a synchronous function. Use `return` for the result. |
| Mapped input | `input`, with a field for each input you add: `input.orderId` | `input`, a dictionary: `input["orderId"]` |
| Workspace variables | `$vars`, for example `$vars.RATE` | `_vars`, for example `_vars["RATE"]` |
| Diagnostics | `console.info(...)` or other supported console methods | `print(...)` |
| Extra packages included | Lodash and Day.js | Standard-library modules from the list below |

JavaScript supports `require` and dynamic `await import(...)`. Available
Node modules are `assert`, `buffer`, `crypto`, `events`, `path`, `querystring`,
`string_decoder`, `url`, `util` and `zlib`. Static import statements fail inside
the function body.

Python uses CPython 3.15.1. The available standard-library modules include
`json`, `math`, `statistics`, `datetime`, `time`, `zoneinfo`, `re`, `decimal`,
`fractions`, `itertools`, `functools`, `collections`, `string`, `textwrap`,
`hashlib`, `hmac`, `base64`, `uuid`, `random`, `urllib.parse`, `html`, `csv`
and `io`. An administrator can allow packages installed in a custom runner
image. [Configure the runner](../operations/single-server.md#code-runner).

Return a plain JSON value. Use strings for dates and for Python integers
outside the safe JSON integer range (±9,007,199,254,740,991). Convert Python
tuples and other non-JSON objects to lists or dictionaries. Convert JavaScript
buffers to strings or arrays. A return value such as JavaScript `undefined`,
Python `NaN`, or a cyclic object fails.

### Isolation and testing

Each Code task runs in isolation. It cannot contact the network, read workflow
credentials, write files, start processes or read another run's data. Use
**HTTP request** for a service and **Read file** for stored file contents.
Variables are the values captured for the run or preview.

Use **Test workflow** to inspect the returned JSON and console messages. A
pinned sample supplies saved output in tests. A published run executes its
Code step. Changing the language, source or time limit can make a sample stale.

## Limits

| Setting | Limit |
| --- | --- |
| Source | 64 KiB per step |
| **Time limit (seconds)** | 5 seconds by default, or less if the instance maximum is lower. The instance maximum defaults to 30 seconds and can be raised to 300. |
| Memory | 64 MiB in the quickstart and single-server setups. The administrator can set 32 MiB to 1 GiB. JavaScript is subject to a heap limit; Python is subject to process memory supervision. |
| Concurrent Code tasks | 1 in the quickstart and single-server setups, configurable from 1 to 16 across both languages. |
| Retained output | 256 KiB, up to 64 levels deep and 10,000 fields or items. |
| Console output | 64 KiB, up to 200 messages and 2,048 characters per message. Longer output can be truncated. |

## If the step fails

- **Syntax or module error:** check **Language** and the reported source
  position. Verify the module is allowed by your instance.
- **Output, time or memory limit:** return fewer fields or process a smaller
  batch per run. Check the effective limits shown in **Setup**.
- **Code is off:** an administrator must enable Code on the instance before
  the step can run or be published.
- **Execution interrupted:** check the run before starting it again. Earlier
  steps may have already performed actions.

## Next

- [Use built-in data steps](data-transforms.md)
- [Read files into JSON](files.md)
- [Reuse workspace variables](variables.md)
