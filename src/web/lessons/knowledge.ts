import type { Lessons } from "./types.ts";

export const knowledge: Lessons = {
	"search/embeddings": {
		body: [
			"An embedding model turns text into a list of numbers, called a vector. It's trained so that texts with similar meanings get vectors that point in similar directions.",
			"“How do I get my money back?” and “refund policy” share no words, yet they land close together. That's what makes searching by meaning possible.",
		],
		trap: "Vectors from different models can't be compared. If you change the model, you have to embed everything again.",
		task: "Embed five sentences, two of which mean the same thing in different words. Predict the closest pair before you compute it.",
	},
	"search/similarity": {
		body: [
			"Cosine similarity compares the direction of two vectors and ignores their length. 1 means the same direction, and 0 means unrelated.",
			"A vector database does this one calculation quickly over many rows. Writing it yourself once removes the mystery.",
		],
		code: {
			language: "text",
			text: "cosine(a, b) = dot(a, b) / (length(a) x length(b))\n\ndot([1, 2], [3, 4]) = 1x3 + 2x4 = 11",
		},
		trap: "There's no universal cut-off for “similar enough”. Scores depend on the model, so choose a threshold from your own examples.",
		task: "Write cosine similarity in plain Python and check it with vectors you can work out on paper.",
	},
	"search/keyword": {
		body: [
			"Keyword search scores documents by the words they share with the query. BM25, the usual formula, gives rare words more weight and stops long documents from winning just by being long.",
			"It's fast, cheap and easy to explain. It also finds the exact things embeddings blur together, like error codes, product numbers and names.",
		],
		code: {
			language: "sql",
			text: "SELECT path, ts_rank(search, query) AS rank\nFROM notes, websearch_to_tsquery('english', 'rate limit') AS query\nWHERE search @@ query\nORDER BY rank DESC\nLIMIT 5;",
		},
		trap: "Postgres's built-in `ts_rank` isn't BM25. It's a fine baseline, but don't call it BM25 in an interview.",
		task: "List three searches where keywords should beat meaning, and three where they should lose. You'll test them in the project.",
	},
	"search/hybrid": {
		body: [
			"Hybrid search runs keyword and semantic search, then merges the two lists. Their scores use different scales, so adding them together makes no sense.",
			"Reciprocal rank fusion solves this by using positions instead of scores. A document near the top of both lists rises above one that tops only one of them.",
		],
		code: {
			language: "text",
			text: "score(document) = sum of 1 / (60 + its position in each list)\n\n1st and 3rd:      1/61 + 1/63 = 0.0323\n1st, not in the other: 1/61   = 0.0164",
		},
		trap: "Hybrid often wins, but not always. If your queries are all product codes, the extra half adds cost and noise.",
		task: "Take two ranked lists of five items and fuse them by hand.",
	},
	"search/index": {
		body: [
			"Comparing a query with every vector gives exact results, and it's quick enough for thousands of rows. At millions you need an index that looks at only a small part of the data.",
			"HNSW is the most common one. It links each vector to its neighbours and walks towards the query, like asking for directions from people who each know the next street. Sometimes it misses a good result, so you tune it for speed or for recall.",
		],
		code: {
			language: "sql",
			text: "CREATE INDEX ON notes USING hnsw (embedding vector_cosine_ops);\n\nSELECT path FROM notes\nORDER BY embedding <=> $1  -- cosine distance: smaller is closer\nLIMIT 5;",
		},
		trap: "The index only helps if the query uses the distance it was built for. Check with `EXPLAIN`.",
		task: "Estimate the memory for one million vectors of 768 numbers at 4 bytes each. Would it fit on your laptop?",
	},
	"search/metadata": {
		body: [
			"Real searches come with rules: only this customer's files, only this year. Store those facts next to each vector and filter on them.",
			"Permissions belong in the query itself. If a forbidden document reaches the model, a polite instruction to ignore it won't protect you.",
		],
		trap: "Filtering after an approximate search can leave you with two results instead of ten. Look at how your database combines filters with its index.",
		task: "Write the test first: user A searches for text that only exists in user B's note, and gets nothing.",
	},
	"rag/parsing": {
		body: [
			"A PDF describes where ink goes, not what the text means. Columns get mixed together, tables lose their structure, and headers repeat in the middle of sentences.",
			"Everything after this step depends on it. Keep the page number and section with each piece of text, because you'll need them for citations.",
		],
		trap: "If a table was scrambled during parsing, no model or prompt can reliably fix it later. Read the extracted text yourself.",
		task: "Extract one page containing a table with two different tools. Compare both with the original by eye.",
	},
	"rag/chunking": {
		body: [
			"You can't embed a whole report as one vector and expect it to match a specific question. So you split it into chunks, and each chunk is what search can find.",
			"Small chunks match precisely but lose their context. Large ones keep the context but blur several topics together. Splitting at headings and paragraphs usually beats cutting every N characters.",
		],
		trap: "“Revenue grew 12%” is useless without knowing whose revenue and when. Add the document and section title to each chunk.",
		task: "Split the same page at 200, 500 and 1,000 tokens. For one question, find the chunk that holds the full answer in each version.",
	},
	"rag/reranking": {
		body: [
			"The first search compares vectors that were made separately, which is fast but rough. A reranker reads the question and a passage together and scores how well they fit.",
			"It's too slow to run on everything, so you fetch perhaps fifty candidates quickly and rerank those to find the best five.",
		],
		code: {
			language: "text",
			text: "question -> fast search (50 passages) -> reranker (best 5) -> model",
		},
		trap: "A reranker can only reorder what the first search found. If the answer isn't in the fifty, it can't help.",
		task: "Find a question whose answer sits in position 6 to 50 of your search. That's the case reranking exists for.",
	},
	"rag/citations": {
		body: [
			"Give each passage an ID, ask the model to attach IDs to its claims, then check in code that those IDs exist. For stronger proof, ask for the exact quote and look for it in the passage.",
			"Refusing is a feature. If the passages don't contain the answer, “I couldn't find that in these filings” is the right result.",
		],
		trap: "A citation can be real and still not support the claim. Check that the source says what the answer says.",
		task: "Write three questions that sound reasonable but can't be answered from your documents. They become permanent tests.",
	},
	"rag/retrieval-evals": {
		body: [
			"A wrong RAG answer has two very different causes: the search missed the passage, or the model had it and misused it. Measure them separately.",
			"Recall@k asks how often the right passage is in the top k results. It needs questions labelled with the correct passage, and no model at all.",
		],
		code: {
			language: "text",
			text: "20 questions, and the right passage is in the top 5 for 15 of them\nrecall@5 = 15 / 20 = 0.75",
		},
		trap: "Changing the prompt when recall is low is wasted effort, because the model never saw the answer.",
		task: "Label ten questions with the page that answers them. Calculate recall@5 by hand once.",
	},
	"rag/alternatives": {
		body: [
			"RAG fetches relevant text for each question. It suits knowledge that's large, changes often or needs permissions. Long context sends everything, which suits a few documents. Fine-tuning changes the model's behaviour, such as its style or format.",
			"They can be combined. A useful first question is whether the model lacks facts or behaves the wrong way.",
		],
		trap: "Fine-tuning is a poor way to add facts. They're hard to update, can't be cited and can't be limited per user.",
		task: "Pick an approach for a 20-page handbook, a million support tickets, and replies in a brand's voice. Give one reason each.",
	},
};
