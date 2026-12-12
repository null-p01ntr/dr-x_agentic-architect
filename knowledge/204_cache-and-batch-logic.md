# Cache and batch logic

Status: FINAL

## Applies when
Making any changes on the project and/or analyzing the project on the cost and time aspects.

Provider note: the prices, lifetimes, minimum sizes and limits here are for Claude, checked in December 2026. The project can use any provider. Other providers differ (some cache automatically, discounts and rules vary). The ideas stay the same: stable prefix first, batch for work nobody waits on. Check the provider's current documentation for the numbers.

## Principles / rules

### Prompt caching: the prefix rule
- A cache is a prefix match. The request is built in this order: tools, then system prompt, then messages (user and assistant turns). The cache covers everything up to a marker (`cache_control`).
- If any byte in the prefix changes, the cache is lost from that point on. Everything after the change is processed again at full price, or written again. You lose the savings and pay extra tokens.
- So: put stable content first, volatile content last.
  1. Tools: never change them during a session. Keep a fixed order (sort by name).
  2. System prompt: frozen. No dates, names, IDs or modes inside it.
  3. Messages: stable context first (documents, examples), then the changing part (the user's question).
- Put the marker at the end of the shared, stable part. Not at the end of the whole prompt, or every request writes a new entry and none is ever read.
- At most 4 markers per request.

### What breaks the prefix
- Session ID, user ID or request ID in the system prompt or early in the prompt.
- Timestamp or "current date" in the system prompt.
- JSON that is built in an unstable way: unsorted keys, sets, a library that reorders fields. The same data gives different bytes.
- Conditional system prompt sections (each flag combination is a different prefix).
- A tool list that changes per user, per request or per mode.
- Switching the model (caches belong to one model).
- Changing thinking or effort settings (this loses the messages cache; on some models more).
- Removing or editing earlier messages in the history.
- Fix: move the changing part after the last marker, make it deterministic, or remove it. To send new instructions mid-conversation, add them after the cached history, not in the top-level system prompt.

### What each change invalidates
| Change | Tools cache | System cache | Messages cache |
|---|:---:|:---:|:---:|
| Tool definitions | Lost | Lost | Lost |
| System prompt text | Kept | Lost | Lost |
| Message content | Kept | Kept | Lost from that point |

Changes at the front cost the most. Tool changes reset everything. (Rows simplified from the API docs. Thinking, effort, images and some toggles have their own effects. See the docs.)

### The two cache lifetimes (TTL)
| | 5-minute write | 1-hour write |
|---|---|---|
| Write cost | 1.25x normal input price | 2x normal input price |
| Read cost | about 0.1x normal input price | about 0.1x normal input price |
| Lasts | 5 minutes after the last use | 1 hour after the last use |
| Good for | prompts used often, close together | documents and context used with long gaps |
| Pays off after | 2 requests | 3 requests |

- Every read refreshes the timer for free. The time counts from the start of the request that wrote or read the entry.
- 5 minutes: cheap, but expires fast. Use it for frequently used prompts (chat, agent loops, steady traffic).
- 1 hour: costs more to write, lasts long. Use it for documents or large context that gets reused with gaps of 5-60 minutes between requests.
- Gap over 1 hour: neither helps. Accept the miss, or refresh on a schedule.
- If you use both in one request, the longer TTL entries must come first.
- Read prices differ by model (about 0.1x on most, lower on some newer models). Check the price page.

### Minimum size
- Each model has a minimum prefix size to be cached. The value depends on the model (from 512 up to 4096 tokens in the current docs).
- A prompt below the minimum never caches. There is no error. You only see `cache_creation_input_tokens` at 0.
- Check the minimum for the exact model you use. A prompt that caches on one model may not on another.

### Check that it works
- Look at `usage` on every response: `cache_creation_input_tokens` (written), `cache_read_input_tokens` (read), `input_tokens` (full price, uncached part).
- Total prompt = all three added together.
- Reads at 0 across requests with the "same" prefix means something is changing it. Compare the exact request bytes of two calls to find it.
- Add a standing check: a second identical request must show reads above 0. Caching often breaks silently later, when someone edits the prompt builder.
- Send the first request and wait for its response to start before sending parallel ones. A cache entry can be read only after the first response begins. Parallel requests sent at once all pay full price.

### Batch
- Batch sends many requests at once and returns the results later (async).
- Discount: 50% off all tokens, input and output.
- The discount stacks with caching: cache reads and writes in a batch are also 50% off.
- Turnaround: most batches finish within 1 hour. The maximum is 24 hours, and that is an expiry, not a promise. Results stay available for 29 days.
- Limits per batch: up to 100,000 requests or 256 MB.
- Results come back in any order. Match them by `custom_id`, never by position.
- Cache hits inside a batch are best effort, because requests run at the same time. Use the 1-hour TTL, and send a first request to warm the cache if you can.
- A batch request is one shot. No tool loop in the middle.
- Each result is one of: succeeded, errored, canceled, expired.

### Retrieved content that repeats
- When many requests retrieve the same documents (a hot set), caching them cuts cost without changing what the model sees. Retrieving fewer chunks also cuts cost, but it changes the input and can drop needed evidence (see `304_optimization`).
- Put the hot set in the cached part of the prompt: after the instructions, in a fixed order, with the marker after it. Chunks that only one request needs go after the marker.
- The hot set must stay byte-identical between requests and be above the minimum size. Rebuild it on a schedule, not per request, because every change to it is a new cache write.
- Check it with cache reads in `usage`, and check that answers still cite the same sources (`202_rag-decisions`).
- Caching retrieval results in your own app saves the search step, not model tokens. It does not replace prompt caching of the documents.

### Response and semantic caching (your own cache, outside the API)
- Response cache: store the full answer for an exact repeated input. Safe only when the answer does not depend on time, user or changing data.
- Semantic cache: reuse an answer for a similar question. Risky. A wrong match returns a wrong answer with full confidence. Use it only for low-risk, non-personal questions, with a strict similarity limit, and check hit quality (see 303).
- Never cache answers that contain personal data, per-user data, or anything that changes often, unless the cache key includes that user and data version.
- Set an expiry and a way to clear it when the source data changes.

## Decision criteria
- Same large, stable context sent many times in a short period: use prompt caching. Always, if the prefix is above the minimum size.
- Prefix changes at the start every time: do not cache. You would only pay the write premium.
- The same retrieved documents show up in many requests: cache them as a hot set before cutting the number of chunks.
- Nobody waits for the answer (evals, backfills, bulk summaries, overnight jobs, scheduled reports): use batch.
- A user or live system waits: never use batch. Use the normal API, plus caching.
- Both fit (large shared context, no one waiting): batch plus caching, with the 1-hour TTL.
- Requests arrive less than 5 minutes apart: 5-minute TTL.
- Requests arrive 5 to 60 minutes apart: 1-hour TTL.
- Long gaps over 1 hour, and first-request speed matters: warm the cache before traffic starts (a request with `max_tokens` 0 writes the cache without an answer). Skip this when traffic is steady.
- Corpus changes often, or is too big for the prompt: see 202 (RAG).
- Total cost depends on volume. Always compare the write premium against the expected number of reads before turning caching on.

## Detailed explanation
Example of the cost logic with the 5-minute TTL: normal price is 1.0. Request 1 writes at 1.25. Request 2 reads at 0.1. Total 1.35 against 2.0 uncached. With the 1-hour TTL: 2.0 + 0.1 = 2.1 for two requests (worse than uncached 2.0), and 2.2 for three against 3.0 uncached. The longer TTL pays off only when the reuse is high and the gaps are long.

Failure and retry handling for batches:
- Resubmit only the failed requests (errored or expired), not the whole batch.
- Keep a stable `custom_id` per request so you can match and retry.
- Make requests safe to run twice (no side effects), because a retry may repeat work.
- Expect a share of failures. Plan for them. Alert if the failure share is high (see 302).

## Anti-patterns
- Putting a timestamp, session ID or user ID in the system prompt.
- Unsorted or unstable JSON in the prefix.
- Changing the tool list during a session, or per user.
- Rarely used tools loaded and unloaded in a way that changes the tool list mid-conversation. This resets the cache.
- Putting the marker at the end of the whole prompt, so each request writes a new entry.
- Turning on caching for prompts under the minimum size and wondering why nothing is cached.
- Using the 1-hour TTL for traffic that arrives every minute (pay double for nothing).
- Using the 5-minute TTL for traffic with 20-minute gaps (the cache expires every time).
- Sending parallel requests at once on a cold cache, so all of them pay the write.
- Never checking `usage` for cache reads, so a silent break goes unnoticed for months.
- Using batch for anything a user is waiting on.
- Assuming batch returns in order, or within 1 hour.
- Re-running a whole batch when only a few requests failed.
- Semantic caching on sensitive or personal data.

## Interactions
- Service levels (104): caching and batch are the main cost levers. Batch fits the "no time pressure" level. Caching fits the "fast and cheap" level.
- RAG (202): the long-context route relies on caching. Changing documents breaks the cache. Retrieved documents that repeat across requests can be cached as a hot set.
- Optimization (304): caching comes first in the cost order because it keeps the model's input the same.
- Tools (201): tools are the first thing in the prefix. A stable tool list is a cache requirement.
- Guardrails (206): keep instructions and untrusted data separate. This also helps caching, because stable instructions go first and the changing data goes last.
- Monitoring (302): track cache read and write tokens, cache hit rate, and batch failure rate.
- Testing (303): offline evals are the best fit for batch plus caching (same rubric and examples in every request).
- Model tiers (103): a model switch resets the cache. Keep the main loop on one model.

## Open questions / not yet decided
None. Defaults used by this file:
- TTL: 5 minutes for steady traffic, 1 hour when gaps between requests are 5 to 60 minutes.
- Alert when the cache hit rate falls 20 points below its baseline for a route (see `302_post-production-monitoring`).
- Semantic cache: off by default. Allow it only for low-risk, non-personal, often repeated questions, after an eval.
- Own response cache: expire it at the speed the source data changes, and clear it on change.
- Prices, minimum sizes and limits: recheck at every model change and every quarter (see `304_optimization`).
