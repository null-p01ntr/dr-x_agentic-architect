# RAG decisions

Status: FINAL

## Applies when
The task needs to search a knowledge base too large or too fast-changing to put in the prompt. Also when the user asks for RAG compatibility in the current project.

Provider note: the Contextual Retrieval figures and the Citations API come from Anthropic. With another provider, use its equivalent for grounded answers and test the effect on your own data.

## Principles / rules
- Dense index: matches by meaning. Use it for free text (docs, emails, support tickets).
- Sparse index (BM25, keyword): matches exact tokens. Use it for IDs, error codes, SKUs, names, and code symbols.
- Hybrid: run both and merge. Each one covers what the other misses. Use it when the data has both free text and exact identifiers.
- Fusion: merge the ranked lists from several retrievers into one list. Reciprocal Rank Fusion (RRF) is the default.
- Go from wide to narrow:
  1. Retrieve: embedding model plus index. Fast and cheap. Return many candidates (50-150).
  2. Rerank: a reranker model (cross-encoder) scores each candidate against the query. Slower and more accurate.
  3. Keep the top 20 chunks by default. Fewer if they are long. Tune with evaluation.
- Add context to each chunk before indexing (Contextual Retrieval). Have a model write 1-2 sentences that place the chunk in its source document. Prepend them before embedding and before BM25. Anthropic's tests cut failed retrievals by about 35% (embeddings alone), 49% (with BM25), and 67% (with reranking).
- Chunk by structure first (headings, sections, functions). Then cap by size. Each chunk must make sense alone. Match the method to the corpus:

| Corpus | Chunking |
|---|---|
| Long structured documents (contracts, reports, manuals) | Hierarchical chunks that follow the sections, or semantic chunks along clause and paragraph boundaries |
| Short records of mixed kinds (tickets, rows, entries) | One record per chunk. Fixed size with overlap only for short records of similar length |
| Code or hierarchical specs | Function or section level, following the code or spec tree (for example the syntax tree), so nesting stays intact |

- Structured data with a schema and indexes (a relational store): query it with filters and aggregates (SQL or an API). Do not embed it for vector search. Filter-and-aggregate questions need exact queries, not similarity.
- Retrieval always depends on the query. Random sampling of the store is never a retrieval strategy.
- Use the Citations API or search-result content blocks so answers point back to their sources.
- Tell the model to say "not found" when the retrieved chunks do not answer the question.
- Evaluate retrieval and generation separately.

## Decision criteria
- Corpus fits in the context window with room to spare (rule of thumb: under ~200k tokens): put it in the prompt and use prompt caching. RAG only adds complexity.
- Corpus is too big for the window, or you pay too much per call to resend it: use RAG.
- Corpus changes often: use RAG. Every change breaks the cache.
- Few queries per hour: caching helps less. The cache lasts 5 minutes by default, or 1 hour if you pay for it. Check the cost before choosing the long-context route.
- Need the model to learn a style, format, or behavior: fine-tune. Do not fine-tune to add knowledge. Use RAG for that.
- Need both: fine-tune for behavior, RAG for facts.
- Recheck the 200k line when the model or its window changes.

## Detailed explanation
Pipeline: chunk, add context, index (dense and sparse), retrieve, fuse, rerank, send the top chunks with citations.

Evaluation:
- Keep a fixed set of real questions with known source chunks.
- Retrieval: recall@k (is the right chunk in the top k?) and MRR.
- Generation: is the answer correct, and is it supported by the chunks?
- Re-run after every change to chunking, models, or k.

## Anti-patterns
- RAG on a corpus that fits in the prompt.
- Dense-only search on data full of IDs and exact terms.
- No reranker. Raw top-k from the index is noisy.
- Chunks that lose their meaning alone ("it", "the above", "this table").
- Sending too many chunks. More is not better.
- No evaluation set. You cannot tell if a change helped.
- Fine-tuning to teach facts.

## Interactions
- Agentic workflows: RAG and agents are not alternatives. An agent can call retrieval as a tool and decide when to search and what to ask (agentic RAG). Use plain RAG for one-shot lookups. Use agentic RAG when questions need several searches.
- Cache and batch (204): the long-context route depends on caching. Corpus changes break it.
- Model tiers (103): use a small model to write chunk context. Use a stronger model for the final answer.
- Tools (201): retrieval is exposed as a tool in agentic setups.
- Security (301): apply access control at retrieval time. Never filter after the model sees the chunk.

## Open questions / not yet decided
None. Defaults used by this file:
- Chunk size: about 500 tokens (range 300-800), overlap 10-20%. Tune with the retrieval eval.
- Embedding and reranker models: choose by testing 2-3 candidates on your own data. Any provider works.
- Top results sent to the model: 20 after reranking. Fewer if the chunks are long.
