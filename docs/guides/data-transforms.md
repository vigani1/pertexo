# Prepare data in a workflow

Data steps prepare values for later steps. Use them to pick fields, reshape lists, check values or format text and numbers.

## Total the paid orders

1. Link **Manual start** to **Filter items**, then link **Summarize items**
   after the filter.
2. On **Filter items**, open **Setup**. Set **Item path** to `$.paid` and
   **Comparison** to **Equals**. In **Inputs**, use **Add input** to map
   `items` from **Run input** at `$.orders` and `value` from **Run input**
   at `$.paid`.
3. On **Summarize items**, open **Setup**. Set **Numeric value** to `$.amount`
   and **Group by** to `$.currency`. In **Inputs**, open **Insert data**
   for `items` and pick `items` from **Filter items**. The mapping reads
   **Step output** at `$.items`.
4. Use **Test workflow** with the input below. The output under `$.groups`
   has a single EUR group with `count: 2` and `sum: 20`.

```json
{
  "paid": true,
  "orders": [
    {"id":"PX-1042","paid":true,"amount":12.5,"currency":"EUR"},
    {"id":"PX-1043","paid":false,"amount":30,"currency":"USD"},
    {"id":"PX-1044","paid":true,"amount":7.5,"currency":"EUR"}
  ]
}
```

Links set the execution order. Mappings select the data a step receives.
**Insert data** shows outputs from linked steps. Select a field or choose
**Step output** and enter a path. `$` means the entire value, `$.amount`
means a field and `$.rows[0]` means the first row.

## Choose a data step

| Step | What it does | Output to map |
| --- | --- | --- |
| **Set fields** | Build an object from named inputs. Use **Add input** to add each field. | `$` for the object, or a path such as `$.orderId`. |
| **Filter items** | Keep records that match. **Field exists** includes null, and **Field is missing** matches an absent field. Comparisons preserve value types and **Contains text** is case-sensitive. | `$.items` |
| **Sort items** | Sort by a number or text field. Equal keys keep their original order. Choose where missing and null keys go. | `$.items` |
| **Remove duplicates** | Keep the first item with each key. Null is a key. With `$`, compares whole values, including array order. | `$.items`, with `$.duplicateCount` and `$.skippedCount` separately. |
| **Summarize items** | Get count, sum, minimum, maximum and average. Optionally group by a field. Choose whether to fail or skip missing values. Wrong types fail. | `$.groups` |
| **Batch items** | Split a list into consecutive batches. The last can be shorter. | `$.batches` |
| **Take first items** | Keep up to the chosen number of items. Zero returns an empty list. | `$.items` |
| **Concatenate lists** | Append `otherItems` to `items`, preserving duplicates, order and nested lists. | `$.items` |
| **Validate** | Check rules for required fields, types, allowed values or bounds. Use `$.valid` in **Condition** to route invalid data. | `$.valid`, `$.issues` and `$.truncated`. |

### Batching work for For each

Set **Items per batch** to 100 and map `$.batches` to **For each**. With 250
orders, the body runs three times. In the body, use **Insert data** and choose
**Whole item** under **This item** to give a bulk operation one batch.
An inner loop that visits every order still counts every iteration.
[See the run limits](for-each.md#limits).

### Dates, numbers and text

| Step | Choices and examples |
| --- | --- |
| **Convert date** | Map `value` from epoch milliseconds, a date such as `2026-01-01` (midnight UTC), or a timestamp with an explicit offset. Return UTC or epoch milliseconds, format for a named zone, convert the zone or add a duration. A day is 24 elapsed hours. Adding a month uses the UTC calendar and clamps to the last day if needed. |
| **Format number** | Map a number into **Decimal**, **Percent** or **Currency**. Choose a locale and fraction digits. `0.25` as a percent can display as `25%`. The result is text for display. |
| **Format text** | Change case, trim, replace, split or truncate. Search and delimiter are literal text. Split keeps empty parts and returns a list under `value`. |

### XML and HTML

**Convert XML** takes `value`. With **XML to JSON**, attributes get an `@_`
prefix, repeated sibling elements become arrays and text beside attributes or
children goes in `#text`. For example, `<order id="PX-1042">Paid</order>`
becomes `{"order":{"@_id":"PX-1042","#text":"Paid"}}` under `value`. With
**JSON to XML**, supply an object with one root. Convert XML preserves strings,
including leading zeros, and refuses DTDs and custom entities.

**Extract HTML** takes HTML text in `value`. Choose **Extract text** or
**Extract attribute**, enter a selector such as `main > a.invoice`, and for an
attribute enter a name such as `href`. Map `$.items` for the results in document
order. Check `$.truncated` to see if the result limit left out matches. The
step reads HTML text without fetching URLs or running scripts.

### Crypto and HMAC signature

**Crypto** offers **Hash text**, **UUID** and **Random ID**. Hash text takes
exact UTF-8 text in `value`. Select SHA-256 or SHA-512 and choose hex or
base64. The legacy MD5 option is unsuitable for security. UUID generates a
version 4 UUID. Random ID generates 1 to 256 URL-safe characters, 24 by default.
Both generate a new value on each execution.

For **HMAC signature**, select a **Signing key** connection and choose SHA-256
or SHA-512 in **Setup**. Map the message in `value`, then read the signature
under `$.value`. Exact characters in the key and message, including spaces and
line breaks, affect the signature.

### Expressions

For calculations, choose **Expression** on a supported input row. For example,
`runInput.price * runInput.quantity` calculates a line total and
`$number(runInput.amount)` converts number text. Expressions use JSONata.
They can read `runInput`, available `nodeOutputs` and `$vars`. Inside a loop,
`loop.item` gives the current item. Open **Expression examples** for samples
and test with your own data. The expression reads its sources before this
step's mapped inputs are available.

## Limits and common fixes

| Limit | What to do |
| --- | --- |
| 4,998 items per list, subject to JSON size and structure | Reduce records or columns before mapping. |
| 100 directly linked predecessors per step | Reduce or summarize outputs in intermediate steps. |
| 100 ms and 1 MiB of result per expression | Use less data or split the calculation. |
| 64 rules and 16 reported issues per **Validate** step | Check `$.truncated` for omitted issues. Group checks into smaller steps if needed. |

Check missing paths and value types first. For example, `"12.5"` is text, so
**Summarize items** needs it converted first. If a bigger CSV, JSON or Excel
source will exceed the inline limits, use [file pages](files.md#work-with-larger-data-as-explicit-pages)
and summarize one page at a time.

## Next

- [Choose which path a run takes](branches.md)
- [Process a list with For each](for-each.md)
- [Read and create files](files.md)
- [Transform data with code](code.md)
