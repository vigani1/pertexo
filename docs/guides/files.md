# Read, create and send files

Read JSON, CSV or Excel in a workflow, create a report from step data, or pass a stored file to email or HTTP.

## Read a CSV of paid orders

1. Save the example below as `orders.csv`.
2. Link **Manual start** to **Read file**. In **Setup**, choose **CSV**.
   Choose **Inline data** under **Output** and **Comma** under **Delimiter**.
   Leave **Convert numbers and booleans** on.
3. Open **Inputs**, choose **Upload file to read**, and select `orders.csv`.
   Wait for **File ready**, then choose **Use file**.
4. Use **Test workflow**. **Read file** returns two rows. In the first,
   `order_id` is text, `amount` is the number `12.5`, and `paid` is `true`.
   To filter those rows, link **Filter items** and map its `items` from
   **Read file** at `$`.

```csv
order_id,amount,paid
PX-1042,12.5,true
PX-1043,30,false
```

## Choose how to read a file

| Format | What you get |
| --- | --- |
| **JSON** | The parsed JSON value. Map `$` for the whole value or a path such as `$.orders` for a field. |
| **CSV** | A list of objects, one per row, keyed by the header. Select comma, semicolon or tab. Headers must be unique and nonblank. With conversion on, values such as `12.5` and `true` become numbers and booleans, while `00123` keeps its leading zeros as text. |
| **Excel** | A list of objects from one sheet in an `.xlsx` workbook. Leave **Sheet** blank for the first visible sheet. Set **Header row** if the workbook starts with a title above its column names. Formulas use their last saved value. |

Choose the format in **Setup**. For CSV or Excel, turn off **Convert numbers
and booleans** to receive cells as text. For Excel with conversion on, cells
already stored as text keep their type, even if they look numeric.

To select a different file each time, map the Read file step's `file` input
from **Run input** at `$.file` and publish. Open **Run with input…**, choose
**Upload file** and keep `file` as the **Input property**. Use the verified
file and choose **Start published version**. A preceding **HTTP request**
that saved a response as a file can
supply its `$.body`. File answers from **Form** or **Request input** use paths
such as `$.values.invoice[0].file`, where `invoice` is the question's field name.

## Create a file from data

Link **Create file** after the step that produces the data. Choose a format in
**Setup**, then map **Data** in **Inputs**.

| Format | What to map |
| --- | --- |
| **CSV** or **Excel** | A list of objects. Use **Columns, in output order** to list fields explicitly, or leave it empty to discover columns from the rows. |
| **JSON** | A JSON value. |
| **Text** | A string. The file keeps the text as supplied, including any final newline. |

For an order report, select CSV and enter `order_id` followed by `amount` in
the column list. The output field `$.file` is a stored file reference. Map it
into another **Read file** step, an HTTP upload or an email attachment.

CSV text that looks like a spreadsheet formula receives a leading apostrophe.
Excel writes such cells as text. Use JSON when exact values and types need to
survive a round trip.

## Work with larger data as explicit pages

For a larger JSON array, CSV or Excel sheet, choose **Output pages** on
**Read file**. The result includes `pages`, `itemCount` and `pageCount`.
Each page is a stored JSON array file.

| What you want | How to use the pages |
| --- | --- |
| Process one page at a time | Map `$.pages` into **For each**. Inside its body, map **This item** → **Whole item** into **Read file** with **JSON** and **Inline data**. Filter or summarize that page. |
| Write the pages to one file | In **Create file**, set **Data source** to **From pages** and map `$.pages` into **Pages**. For CSV or Excel, list the columns explicitly. |
| Get pages from an HTTP response | Use the HTTP pagination option [Save items as pages](http-requests.md#save-items-as-pages). |

A wide record can make pages smaller. Each record must fit in one page, and
every page must be saved before the step returns a result. The ordinary run
limits still apply when iterating over records.

## Send a file

For a raw **HTTP request** body, open **Inputs** → **Raw body** and use
**Upload body file** followed by **Use file as body**, or map the body from
a file reference. For an API that expects a form upload, choose **Form parts**,
add a file part with the API's field name and map the file. For example, use
field `report` with filename `paid-orders.csv`. Remove any custom
`Content-Type` from the HTTP step and its connection so Pertexo can supply the
multipart boundary. Use POST, PUT, PATCH or DELETE for these requests.

### Attach files to an email

Link **Send email** after **Create file**. In **Inputs**, choose **Attach a
file** and select the earlier step's `file`. To set the displayed filename,
edit **Name in the email** to `paid-orders.csv`. Use **Upload a file** to add
a fixed attachment, or choose a form's file answer to include all the
files uploaded for that question.

## Limits

| Operation | Limit |
| --- | --- |
| Read or create an inline file | 1 MiB. Parsed data and mapped values also have JSON limits. |
| Read or create from pages | 10 MiB for the source or generated file. Each page is up to 64 KiB and 1,000 records. A set holds up to 256 pages, 100,000 records and 10 MiB of page data. |
| Read an Excel workbook | Up to 1,000 archive parts, 100 MiB uncompressed, 256 sheets and 1,000,000 cells read per step. |
| HTTP raw file or multipart body | 10 MiB, or the lower limit configured for storage. Multipart allows up to 64 parts and counts headers and boundaries in the body size. |
| Email attachments | Up to 10 files and 8 MiB of base64-encoded data, about 6 MiB before encoding. |

A saved draft, published version or retained run can keep a file available.
An unused finalized upload is eligible for cleanup after 30 days. Unsubmitted
form uploads have shorter lifetimes.

## If a file cannot be used

- **Upload still pending:** wait for **File ready**, then insert the mapping.
  Save the workflow to retain that file reference with the draft. Use
  **Check and retry same file** if the upload needs verification.
- **File unavailable:** re-upload it in the current workspace. Workflow
  exports carry references. Importing in a new workspace requires uploading
  the files there and replacing those references.
- **Malformed data or missing headers:** check the format, delimiter, header
  row and sheet name. The step reports parsing details when available.
- **Too large:** choose pages for suitable data, reduce columns or split the
  file. Leave room for multipart headers when sending near the size limit.

## Next

- [Filter and summarize rows](data-transforms.md)
- [Process lists and pages with For each](for-each.md)
- [Send files over HTTP](http-requests.md)
- [Accept file uploads through forms](forms.md#file-questions)
