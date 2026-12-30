# When a step fails

Pertexo tries a failed step again when that is safe. When a second try could do
something twice, it stops and asks you.

Services go down, connections drop and APIs ask you to slow down, so most
failures fix themselves on the next try. Charging a customer again does not.

**In short**

- A temporary failure gets up to **three tries in total**, a second or two apart.
- A mistake, such as a wrong password or a page that doesn't exist, fails at once.
- An action that may already have happened is **never repeated automatically**.
  The run ends as **Outcome unknown** until you decide.

## What you'll see

Say an order workflow checks stock with an HTTP request, and the stock service
is down for a moment. Open the run and select the step:

1. **Attempt 1 failed**
2. **Retry scheduled**, with a countdown such as "retry in 1s"
3. **Attempt 2 succeeded**

The run then carries on as if nothing had happened. Every attempt stays in the
run's history, so you can see later that the service had a bad moment.

## What gets another try

| What happened | What Pertexo does |
| --- | --- |
| The service couldn't be reached, or took too long | Tries again, if repeating is safe |
| The service had an internal error (HTTP 500–599) | Tries again, if repeating is safe |
| The service said "too many requests" (HTTP 429) | Waits as long as it asks, up to one minute, then tries again, if repeating is safe |
| Your sign-in or key was refused (HTTP 401 or 403) | Fails at once |
| The request was wrong (most other HTTP 4xx answers, such as 404) | Fails at once |
| The step's setup is wrong | Fails at once |
| You canceled the run, or it passed its deadline | Stops |

If the last try fails too, the step fails. It follows its **On failure** link if
it has one. Otherwise the run fails.

## What "safe to repeat" means

Reading something twice changes nothing. Sending something twice might. Pertexo
decides by what the step does:

| Step | Repeated automatically? |
| --- | --- |
| **HTTP request** with GET or HEAD | Yes. It only reads. |
| **HTTP request** with POST, PUT, PATCH or DELETE | Only if nothing was sent, for example because the address couldn't be looked up. |
| **Send Slack message** | Only if Slack clearly didn't post it, for example when it answers "too many requests". |
| **Send email** through Resend | Yes. Each try carries the same key, so Resend can recognize a repeat. |
| **Send email** through your own SMTP server | Only if the server clearly didn't accept it. |
| **Database** (PostgreSQL) | Only for temporary failures when the database clearly didn't commit the operation. |
| **AI Model** | Yes, for temporary failures. Your provider may charge for each try. |
| **Agent** | Temporary model failures can retry within the same turn. Each tool follows its own retry rules. An unknown tool outcome stops the run. |

> [!CAUTION]
> **POST requests and rate limits**
>
> If a service answers a POST, PUT, PATCH or DELETE with "too many requests", the
> step fails after one try, whatever its retry settings say. If you expect rate
> limits, add an **On failure** link, or turn on **Return error responses** and
> check the status with a Condition.

## When the outcome is unknown

Imagine you ask a warehouse to ship an order, and the connection drops before it
answers. Did it ship? Pertexo can't know. Asking again could ship it twice, so
the run stops as **Outcome unknown**.

1. **Check the other service.** Look for the order, the message or the payment.
2. **If it didn't happen**, open the run and choose **Retry from this step**.
   Earlier steps keep their saved results and don't run again. Pertexo asks you
   to confirm, because it still can't rule out a repeat.
3. **If it did happen**, don't retry. Finish what's left by hand, or in a
   separate workflow.

> [!CAUTION]
> **Replay starts from the beginning**
>
> **Replay** starts a new run from the first step, so everything that already
> worked happens again. Use it only when that is fine.

**Retry from this step** works for a single path of steps, including Conditions.
It isn't available yet for runs with loops, joins, Wait, Call workflow, failure
links or stored files. Pertexo tells you when that's the case.

## Change the tries for one step

Select the step, open **Setup**, then **Retries**, and choose a **Retry policy**:

| Policy | Tries in total | Wait between tries |
| --- | --- | --- |
| **Platform default** | 3 | About 1 second, then about 2 seconds |
| **Do not retry** | 1 | None |
| **Custom** | 2 to 5 | The same every time, from 1 to 60 seconds |

The first try counts. **Max tries** at 5 and **Wait between tries (in
seconds)** at 2 means one try and up to four more, two seconds apart.

The default waits vary a little on purpose, so that many runs don't all return to
a struggling service at the same moment. If a service asks for a longer wait than
yours, Pertexo waits longer. If it asks for more than a minute, the step stops
and says so.

**Publish** to use the new setting. Runs that already started keep the version
they started with.

Triggers and flow steps, such as Condition, For each, Wait and Approval, have no
retry settings. Steps inside a loop or a branch do.

## Good to know

- **Retries don't extend a deadline.** If the workflow has a maximum run
  duration, waiting counts towards it.
- **More tries don't make a step safer.** The setting never makes Pertexo repeat
  an action that may already have happened.
- **A crash follows the same rule.** If the server stops in the middle of a step,
  Pertexo picks it up again only when that can't do something twice.
- **Test step tries once.** Use **Test workflow** to see retries at work.
- **HTTP pages start over.** If a step reads several pages and one fails, the next
  try begins at page one.

## Next

- [HTTP requests](http-requests.md)
- [Approvals](approvals.md)
- [Run another workflow when one fails](error-workflows.md)
