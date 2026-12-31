export interface Topic {
	/** Stored in the database. Never rename or reuse one. */
	id: string;
	title: string;
	why: string;
}

export interface Task {
	/** Stored in the database, like a topic's. Never rename or reuse one. */
	id: string;
	title: string;
	detail: string;
}

export interface Phase {
	id: string;
	title: string;
	/** What you can do once the phase is finished. */
	outcome: string;
	stageIds: Array<string>;
}

export interface Tool {
	name: string;
	when: string;
}

export interface Stage {
	id: string;
	shortTitle: string;
	/** Finishing a stage gives the robot a part. These are its lines before and after. */
	robot: { part: string; need: string; done: string };
	title: string;
	goal: string;
	topics: Array<Topic>;
	project: Topic & {
		flagship?: boolean;
		/** What it reuses from earlier projects. */
		buildsOn: string;
		tasks: Array<Task>;
		doneWhen: Array<string>;
	};
	questions: Array<string>;
	tools: Array<Tool>;
	links: Array<{ label: string; url: string }>;
}

export const phases: Array<Phase> = [
	{
		id: "foundations",
		title: "Foundations",
		outcome: "You can call any model or API from Python and trust what comes back.",
		stageIds: ["python", "llm"],
	},
	{
		id: "knowledge",
		title: "Give it knowledge",
		outcome: "You can build AI that answers from real documents and shows its sources.",
		stageIds: ["search", "rag"],
	},
	{
		id: "action",
		title: "Let it act",
		outcome: "You can build agents that use tools, pause for people and connect to real systems.",
		stageIds: ["agents", "langgraph", "mcp"],
	},
	{
		id: "ship",
		title: "Make it real",
		outcome: "You can prove it works, run it for users and explain every choice.",
		stageIds: ["evals", "production", "interviews"],
	},
];

export const stages: Array<Stage> = [
	{
		id: "python",
		shortTitle: "Python",
		robot: {
			part: "legs",
			need: "I can’t stand up yet. Finish this module and I get legs.",
			done: "Look, I’ve got legs!",
		},
		title: "Python for a TypeScript developer",
		goal: "Write Python you'd be happy to have reviewed: typed, tested and calm when an API misbehaves.",
		topics: [
			{
				id: "python/uv",
				title: "uv projects",
				why: "One tool for Python versions, environments and lockfiles. Think npm plus nvm.",
			},
			{
				id: "python/typing",
				title: "Type hints",
				why: "Python ignores them at runtime, so a type checker has to enforce them.",
			},
			{
				id: "python/pydantic",
				title: "Pydantic models",
				why: "Validates data at the edges like Zod does. Most AI libraries build on it.",
			},
			{
				id: "python/httpx",
				title: "HTTP with timeouts and retries",
				why: "Every model call is a slow, unreliable network request.",
			},
			{
				id: "python/async",
				title: "asyncio",
				why: "Agents spend most of their time waiting, so run that waiting in parallel.",
			},
			{
				id: "python/pytest",
				title: "pytest",
				why: "Test the parsing and failure paths without calling the real API.",
			},
		],
		project: {
			id: "python/project",
			buildsOn: "Nothing. This is the first rung.",
			tasks: [
				{
					id: "python/task-fetch",
					title: "Fetch one forecast",
					detail:
						"Call Open-Meteo for a latitude and longitude, with a timeout, and print the temperature.",
				},
				{
					id: "python/task-validate",
					title: "Validate the response",
					detail:
						"Parse it with a Pydantic model, and show a clear message when the shape is wrong.",
				},
				{
					id: "python/task-stocks",
					title: "Add a stocks source",
					detail:
						"Fetch a price for a ticker behind the same interface, and handle a ticker that doesn't exist.",
				},
				{
					id: "python/task-cache",
					title: "Cache and retry",
					detail: "Save responses for a few minutes, and retry only the errors worth retrying.",
				},
				{
					id: "python/task-tests",
					title: "Test it with the network off",
					detail: "Cover the success, timeout, bad ticker and changed-shape paths.",
				},
			],
			title: "Weather and stocks CLI",
			why: "Fetch from two public APIs, validate, cache, and print a clean report.",
			doneWhen: [
				"It survives a timeout, a bad ticker and a changed response shape",
				"A second run within the cache window makes no network calls",
				"Tests pass with the network off",
			],
		},
		questions: [
			"When does retrying a request make an outage worse?",
			"What does Pydantic give you that type hints don't?",
			"When does asyncio not make a program faster?",
		],
		tools: [
			{ name: "Poetry", when: "You join an older project that already uses it." },
			{ name: "requests", when: "You need a simple script with no async." },
			{ name: "Scrapy", when: "You're crawling many pages, not calling an API." },
			{ name: "Playwright", when: "The data only appears after JavaScript runs." },
		],
		links: [
			{ label: "uv docs", url: "https://docs.astral.sh/uv/" },
			{ label: "Pydantic docs", url: "https://docs.pydantic.dev/latest/" },
			{ label: "roadmap.sh: AI engineer", url: "https://roadmap.sh/ai-engineer" },
		],
	},
	{
		id: "llm",
		shortTitle: "Models",
		robot: {
			part: "brain",
			need: "There’s nothing in my head yet. This module gives me a brain.",
			done: "I’ve got a brain. I feel smarter already.",
		},
		title: "How language models behave",
		goal: "Predict what a model will do, what it will cost and how it will fail before you call it.",
		topics: [
			{
				id: "llm/tokens",
				title: "Tokens and context",
				why: "They set your cost, your speed and how much the model can see.",
			},
			{
				id: "llm/sampling",
				title: "Sampling",
				why: "Why the same prompt can give different answers, and what temperature changes.",
			},
			{
				id: "llm/training",
				title: "Training or inference",
				why: "Models don't learn from your chats. You can only change what you send.",
			},
			{
				id: "llm/prompts",
				title: "Prompt structure",
				why: "Clear instructions, examples and boundaries beat clever wording.",
			},
			{
				id: "llm/structured",
				title: "Structured output",
				why: "Your code needs data it can trust, not a paragraph.",
			},
			{
				id: "llm/streaming",
				title: "Streaming and caching",
				why: "Two of the cheapest ways to make an app feel faster and cost less.",
			},
			{
				id: "llm/choosing",
				title: "Choosing a model",
				why: "Quality, speed, price and privacy pull in different directions.",
			},
		],
		project: {
			id: "llm/project",
			buildsOn: "The weather and stocks CLI supplies the facts.",
			tasks: [
				{
					id: "llm/task-first-call",
					title: "Call a local model",
					detail: "Send the CLI's data to a model in Ollama and print what comes back.",
				},
				{
					id: "llm/task-schema",
					title: "Ask for structured output",
					detail: "Define the report as a Pydantic model, and reject anything that doesn't fit.",
				},
				{
					id: "llm/task-check-numbers",
					title: "Check every number",
					detail: "Compare each figure in the report with the source data, in plain code.",
				},
				{
					id: "llm/task-hosted",
					title: "Add a hosted model",
					detail: "Switch models with one setting, and record speed and token counts for both.",
				},
				{
					id: "llm/task-cases",
					title: "Score ten saved cases",
					detail: "Run both models on the same inputs and put the results in a table.",
				},
			],
			title: "Daily briefing",
			why: "Turn the weather and stocks data into a validated written report.",
			doneWhen: [
				"The same code runs on a local model and a hosted one",
				"Every number in the report is checked against the source data",
				"Ten saved cases score each model, with speed and token counts",
			],
		},
		questions: [
			"Why does a model state wrong facts so confidently?",
			"How would you halve the cost of an LLM feature?",
			"When would you run a small local model instead of a large hosted one?",
		],
		tools: [
			{
				name: "OpenAI, Claude, Gemini",
				when: "You want the strongest models and no servers to run.",
			},
			{ name: "Ollama", when: "You want free, private models on your own machine." },
			{ name: "OpenRouter", when: "You want to compare many models through one account." },
			{ name: "LiteLLM", when: "A team needs one internal gateway with budgets and logs." },
			{ name: "Hugging Face", when: "You need open models, datasets or model cards." },
		],
		links: [
			{ label: "Prompt engineering guide", url: "https://www.promptingguide.ai/" },
			{ label: "Ollama docs", url: "https://docs.ollama.com/" },
			{
				label: "Hugging Face LLM course",
				url: "https://huggingface.co/learn/llm-course/chapter1/1",
			},
		],
	},
	{
		id: "search",
		shortTitle: "Search",
		robot: {
			part: "antenna",
			need: "I can’t find anything out here. An antenna would help.",
			done: "My antenna works. I can find things now.",
		},
		title: "Embeddings and search",
		goal: "Find the right text by meaning, and know when plain keyword search is better.",
		topics: [
			{
				id: "search/embeddings",
				title: "Embeddings",
				why: "Text becomes a list of numbers, and similar meanings land close together.",
			},
			{
				id: "search/similarity",
				title: "Similarity by hand",
				why: "Write cosine similarity once so vector databases stop being magic.",
			},
			{
				id: "search/keyword",
				title: "Keyword search",
				why: "Still the best at names, codes and exact phrases.",
			},
			{
				id: "search/hybrid",
				title: "Hybrid search",
				why: "Combining both usually beats either one alone.",
			},
			{
				id: "search/index",
				title: "Vector indexes",
				why: "They trade a little accuracy for a lot of speed.",
			},
			{
				id: "search/metadata",
				title: "Filters and permissions",
				why: "Search must never return something the user isn't allowed to see.",
			},
		],
		project: {
			id: "search/project",
			buildsOn: "The habit from project 2 of scoring results on saved cases.",
			tasks: [
				{
					id: "search/task-collect",
					title: "Collect your text",
					detail:
						"Read your READMEs, notes and docs, and store each with its path and a content hash.",
				},
				{
					id: "search/task-keyword",
					title: "Build keyword search",
					detail: "Use Postgres full-text search. This is the baseline to beat.",
				},
				{
					id: "search/task-vector",
					title: "Add semantic search",
					detail: "Create embeddings with a local model and query them with pgvector.",
				},
				{
					id: "search/task-fuse",
					title: "Combine the two",
					detail:
						"Merge both rankings with reciprocal rank fusion and show all three lists side by side.",
				},
				{
					id: "search/task-measure",
					title: "Measure which one wins",
					detail: "Write twenty queries with known answers and compare recall@5.",
				},
			],
			title: "Search your own repos and notes",
			why: "Search everything you've built by meaning, using Postgres and pgvector.",
			doneWhen: [
				"Keyword, semantic and hybrid results appear side by side",
				"Twenty test queries show which approach wins, and by how much",
				"Re-indexing only touches files that changed",
			],
		},
		questions: [
			"When does keyword search beat semantic search?",
			"What happens to your index if you change embedding model?",
			"Do you need a vector database for 10,000 documents?",
		],
		tools: [
			{ name: "Pinecone", when: "You want a managed service and don't want to tune it." },
			{ name: "Qdrant", when: "You want a fast open-source engine with strong filtering." },
			{ name: "Weaviate", when: "You want hybrid search and embedding built in." },
			{ name: "Chroma", when: "You're prototyping on your laptop." },
			{ name: "Cloudflare Vectorize", when: "Your app already runs on Workers." },
		],
		links: [
			{ label: "pgvector", url: "https://github.com/pgvector/pgvector" },
			{ label: "Sentence Transformers", url: "https://sbert.net/" },
		],
	},
	{
		id: "rag",
		shortTitle: "Documents",
		robot: {
			part: "library",
			need: "I keep making things up. Give me a library to check.",
			done: "I’ve got a library, so I can show my sources.",
		},
		title: "Answering from documents",
		goal: "Build retrieval-augmented generation (RAG) that cites its sources and says when it doesn't know.",
		topics: [
			{
				id: "rag/parsing",
				title: "Parsing documents",
				why: "Tables and PDFs are where many RAG systems quietly break.",
			},
			{
				id: "rag/chunking",
				title: "Chunking",
				why: "How you split the text decides what can be found.",
			},
			{
				id: "rag/reranking",
				title: "Reranking",
				why: "A second, slower pass moves the best passages to the top.",
			},
			{
				id: "rag/citations",
				title: "Citations and refusals",
				why: "People can check an answer that points at its source.",
			},
			{
				id: "rag/retrieval-evals",
				title: "Retrieval scores",
				why: "Recall@k tells you whether the search failed or the model did.",
			},
			{
				id: "rag/alternatives",
				title: "RAG, long context or fine-tuning",
				why: "Three tools that get confused, and a common interview question.",
			},
		],
		project: {
			id: "rag/project",
			flagship: true,
			buildsOn: "The search engine from project 3 finds the passages.",
			tasks: [
				{
					id: "rag/task-ingest",
					title: "Load two filings",
					detail: "Download two annual reports from SEC EDGAR and keep page numbers with the text.",
				},
				{
					id: "rag/task-retrieve",
					title: "Find the right pages",
					detail: "Chunk the text, search it, then rerank the top results.",
				},
				{
					id: "rag/task-answer",
					title: "Answer with citations",
					detail: "Return each claim with the page it came from, and check that the page exists.",
				},
				{
					id: "rag/task-refuse",
					title: "Say “I don't know”",
					detail:
						"Decline when the passages don't contain the answer, and test it with trick questions.",
				},
				{
					id: "rag/task-score",
					title: "Publish the scores",
					detail: "Label thirty questions, then report retrieval and answer scores separately.",
				},
			],
			title: "Filings Analyst",
			why: "Ask questions about public company filings and get answers with page citations.",
			doneWhen: [
				"Every claim links to the exact page it came from",
				"It declines questions the filings can't answer",
				"The README publishes retrieval and answer scores, including failures",
			],
		},
		questions: [
			"An answer is wrong. How do you find out which step failed?",
			"How would you choose a chunk size?",
			"When is long context a better choice than RAG?",
		],
		tools: [
			{ name: "LlamaIndex", when: "Your app is mostly about loading and querying documents." },
			{ name: "Haystack", when: "You want explicit, production-style search pipelines." },
			{ name: "Cohere Rerank", when: "You want better ranking without hosting a model." },
			{ name: "GraphRAG", when: "Questions depend on relationships across many documents." },
		],
		links: [
			{
				label: "SEC EDGAR APIs",
				url: "https://www.sec.gov/search-filings/edgar-application-programming-interfaces",
			},
			{ label: "Ragas metrics", url: "https://docs.ragas.io/en/stable/" },
		],
	},
	{
		id: "agents",
		shortTitle: "Agents",
		robot: {
			part: "arms",
			need: "I can talk, but I can’t do anything. I need arms.",
			done: "I’ve got arms! I can use tools now.",
		},
		title: "Agents from scratch",
		goal: "Write the agent loop yourself, so no framework can hide it from you later.",
		topics: [
			{
				id: "agents/tools",
				title: "Tool calling",
				why: "The model asks for a tool. Your code decides whether to run it.",
			},
			{
				id: "agents/loop",
				title: "The agent loop",
				why: "Reason, act, look at the result, repeat.",
			},
			{
				id: "agents/stopping",
				title: "Stopping and budgets",
				why: "Limit steps, time and money, or one bad run can use all three.",
			},
			{
				id: "agents/errors",
				title: "Tool errors",
				why: "A useful error message lets the model fix its own mistake.",
			},
			{
				id: "agents/memory",
				title: "Memory",
				why: "Decide what to keep, what to summarise and what to forget.",
			},
			{
				id: "agents/context",
				title: "Context engineering",
				why: "Most agent failures come from what the model was or wasn't shown.",
			},
			{
				id: "agents/workflow",
				title: "Workflow or agent",
				why: "If you already know the steps, plain code is cheaper and safer.",
			},
		],
		project: {
			id: "agents/project",
			buildsOn: "Projects 1, 3 and 4 become the agent's tools.",
			tasks: [
				{
					id: "agents/task-tools",
					title: "Describe three tools",
					detail: "Wrap weather, search and filings as functions with typed inputs.",
				},
				{
					id: "agents/task-loop",
					title: "Write the loop",
					detail:
						"Send messages, run the requested tool, add its result, and repeat until there's an answer.",
				},
				{
					id: "agents/task-limits",
					title: "Add limits",
					detail:
						"Stop on a maximum number of steps, seconds and tokens, and say which one was hit.",
				},
				{
					id: "agents/task-recover",
					title: "Recover from tool errors",
					detail: "Return errors the model can act on, and detect the same call being repeated.",
				},
				{
					id: "agents/task-trace",
					title: "Save a trace",
					detail:
						"Record every message and tool call as JSON, and replay a run without calling the model.",
				},
			],
			title: "An agent with no framework",
			why: "Answer research questions using your earlier projects as tools.",
			doneWhen: [
				"The core loop is short enough to explain line by line",
				"It stops cleanly at its step, time and cost limits",
				"Every run saves a trace you can replay",
			],
		},
		questions: [
			"What separates an agent from a workflow?",
			"Your agent keeps calling the same tool. What do you check?",
			"How do you make a tool safe to retry?",
		],
		tools: [
			{ name: "OpenAI Agents SDK", when: "You want a light framework with handoffs and tracing." },
			{ name: "Claude Agent SDK", when: "You want an agent that works with files and a terminal." },
			{ name: "Pydantic AI", when: "You want typed agents that feel like FastAPI." },
			{ name: "Vercel AI SDK", when: "The agent lives inside a TypeScript web app." },
		],
		links: [
			{
				label: "Building effective agents",
				url: "https://www.anthropic.com/engineering/building-effective-agents",
			},
			{ label: "ReAct paper", url: "https://arxiv.org/abs/2210.03629" },
		],
	},
	{
		id: "langgraph",
		shortTitle: "LangGraph",
		robot: {
			part: "control panel",
			need: "I lose my place halfway through a job. I need a control panel.",
			done: "I can pause now, and pick up where I left off.",
		},
		title: "LangChain and LangGraph",
		goal: "Use the popular framework on purpose, and be able to say what it gained you.",
		topics: [
			{
				id: "langgraph/create-agent",
				title: "create_agent",
				why: "LangChain's ready-made loop, running on LangGraph underneath.",
			},
			{
				id: "langgraph/state",
				title: "State graphs",
				why: "Draw the flow as steps and decisions that share one state.",
			},
			{
				id: "langgraph/checkpoints",
				title: "Checkpoints",
				why: "Save progress so a crash or restart doesn't lose the run.",
			},
			{
				id: "langgraph/approval",
				title: "Human approval",
				why: "Pause before anything risky and continue once a person agrees.",
			},
			{
				id: "langgraph/multi-agent",
				title: "Multiple agents",
				why: "Useful for separate contexts, and often a costly mistake otherwise.",
			},
		],
		project: {
			id: "langgraph/project",
			buildsOn: "Rebuilds the agent from project 5, using the same tests.",
			tasks: [
				{
					id: "langgraph/task-port",
					title: "Port the agent",
					detail: "Recreate the tools and loop as a graph, and make the project 5 tests pass.",
				},
				{
					id: "langgraph/task-persist",
					title: "Save checkpoints",
					detail: "Store state in Postgres or SQLite, stop the process mid-run, and resume it.",
				},
				{
					id: "langgraph/task-approve",
					title: "Pause for approval",
					detail: "Interrupt before a risky tool and continue with the person's decision.",
				},
				{
					id: "langgraph/task-compare",
					title: "Compare both versions",
					detail: "Write up lines of code, speed, token use and what each one made easier.",
				},
			],
			title: "Rebuild it in LangGraph",
			why: "Same agent, same tests, now with checkpoints and an approval step.",
			doneWhen: [
				"Stop it mid-run and it continues where it left off",
				"Risky actions wait for approval",
				"A short write-up compares both versions with numbers",
			],
		},
		questions: [
			"What did LangGraph give you that your own loop didn't?",
			"When would you not use a framework?",
			"How do you resume a run without repeating a payment?",
		],
		tools: [
			{ name: "CrewAI", when: "You want role-based teams of agents quickly." },
			{ name: "Google ADK", when: "You're building on Google Cloud." },
			{ name: "Temporal", when: "Long jobs must survive any crash, with or without AI." },
			{ name: "n8n", when: "The job is connecting apps and a visual editor is enough." },
		],
		links: [
			{
				label: "LangGraph overview",
				url: "https://docs.langchain.com/oss/python/langgraph/overview",
			},
			{ label: "LangChain agents", url: "https://docs.langchain.com/oss/python/langchain/agents" },
		],
	},
	{
		id: "mcp",
		shortTitle: "MCP",
		robot: {
			part: "plug",
			need: "I can’t connect to anything. I need a plug.",
			done: "I’ve got a plug. Connect me to something real.",
		},
		title: "Model Context Protocol",
		goal: "Give any AI app safe access to a real system through one standard interface.",
		topics: [
			{
				id: "mcp/roles",
				title: "Hosts, clients and servers",
				why: "Who runs what, and who is trusted with what.",
			},
			{
				id: "mcp/primitives",
				title: "Tools, resources and prompts",
				why: "Three ways to offer something, each controlled by someone different.",
			},
			{
				id: "mcp/transport",
				title: "Local and remote servers",
				why: "The July 2026 version made remote servers stateless and easier to scale.",
			},
			{
				id: "mcp/auth",
				title: "Authorization",
				why: "Act as the user with their permissions, never as an all-powerful admin.",
			},
			{
				id: "mcp/design",
				title: "Designing tools for models",
				why: "A few clear tools work better than a copy of your whole API.",
			},
			{
				id: "mcp/security",
				title: "MCP security",
				why: "Tool descriptions and results are untrusted text the model will read.",
			},
		],
		project: {
			id: "mcp/project",
			buildsOn: "Your existing ERP is the system, and the agent from project 6 is one client.",
			tasks: [
				{
					id: "mcp/task-read-tools",
					title: "Add two read-only tools",
					detail: "Look up stock and orders, and try them in MCP Inspector before using a model.",
				},
				{
					id: "mcp/task-identity",
					title: "Act as the signed-in user",
					detail: "Apply the ERP's roles to every call, and test that a limited user is refused.",
				},
				{
					id: "mcp/task-write-tool",
					title: "Add one safe write",
					detail: "Propose a change, wait for approval, then apply it once and log it.",
				},
				{
					id: "mcp/task-two-clients",
					title: "Connect two apps",
					detail: "Use the same server from a desktop AI app and from your own agent.",
				},
			],
			title: "MCP server for the ERP",
			why: "Ask about stock and orders in plain language, using your existing ERP.",
			doneWhen: [
				"Read-only tools respect the ERP's existing roles",
				"Changes need approval and are written to an audit log",
				"It works in at least two different MCP apps",
			],
		},
		questions: [
			"Why use MCP instead of giving the model your REST API?",
			"How could a malicious MCP server attack a user?",
			"What does stateless change about scaling a server?",
		],
		tools: [
			{ name: "FastMCP", when: "You want to build Python servers with little code." },
			{ name: "MCP Inspector", when: "You need to test a server without a model." },
			{ name: "OpenAPI", when: "Other programs are the main users, not AI apps." },
		],
		links: [
			{ label: "MCP documentation", url: "https://modelcontextprotocol.io/" },
			{
				label: "July 2026 spec changes",
				url: "https://modelcontextprotocol.io/specification/2026-07-28/changelog",
			},
		],
	},
	{
		id: "evals",
		shortTitle: "Evals",
		robot: {
			part: "shield",
			need: "Am I any good? I need tests, and a shield.",
			done: "I’m tested, and much harder to trick.",
		},
		title: "Evals, tracing and safety",
		goal: "Prove a change made things better, and find out about failures before your users do.",
		topics: [
			{
				id: "evals/dataset",
				title: "Test sets from real failures",
				why: "Thirty real cases teach you more than a thousand invented ones.",
			},
			{
				id: "evals/code-checks",
				title: "Checks in code",
				why: "Fast, free and exact. Use them wherever the answer can be computed.",
			},
			{
				id: "evals/judges",
				title: "Models as judges",
				why: "Only trust one after comparing it with your own labels.",
			},
			{
				id: "evals/tracing",
				title: "Tracing",
				why: "See every step, token and cost behind one bad answer.",
			},
			{
				id: "evals/injection",
				title: "Prompt injection",
				why: "Text the model reads can try to give it orders. Limit what it can do.",
			},
			{
				id: "evals/regression",
				title: "Evals in CI",
				why: "Block a prompt change that makes results worse, like any failing test.",
			},
		],
		project: {
			id: "evals/project",
			buildsOn: "Tests projects 4 to 7.",
			tasks: [
				{
					id: "evals/task-failures",
					title: "Collect real failures",
					detail: "Read fifty traces and group what went wrong. The groups become your evals.",
				},
				{
					id: "evals/task-checks",
					title: "Write code checks",
					detail: "Cover citations, limits, formats and permissions without using a model.",
				},
				{
					id: "evals/task-judge",
					title: "Build one judge",
					detail: "Label examples yourself, then measure how often the judge agrees with you.",
				},
				{
					id: "evals/task-attacks",
					title: "Attack your own agent",
					detail:
						"Hide instructions in documents and tool results, and check that nothing risky happens.",
				},
				{
					id: "evals/task-ci",
					title: "Block bad changes",
					detail: "Run the set in GitHub Actions and fail the build when a score drops.",
				},
			],
			title: "Test everything so far",
			why: "Add evals, tracing and attack tests to Filings Analyst and your agent.",
			doneWhen: [
				"A worse prompt fails the build",
				"Your judge's agreement with your own labels is published",
				"A set of injection attacks runs on every change",
			],
		},
		questions: [
			"How do you know your judge model is right?",
			"Quality dropped overnight and nobody deployed. What happened?",
			"Can prompt injection be fully prevented?",
		],
		tools: [
			{ name: "Langfuse", when: "You want open-source tracing you can host yourself." },
			{ name: "LangSmith", when: "Your team is already on LangChain." },
			{ name: "Arize Phoenix", when: "You want tracing built on OpenTelemetry." },
			{ name: "Ragas", when: "You're scoring a RAG system." },
			{ name: "DeepEval", when: "You want evals that look like pytest." },
		],
		links: [
			{ label: "Langfuse docs", url: "https://langfuse.com/docs" },
			{ label: "OWASP Top 10 for LLM apps", url: "https://genai.owasp.org/llm-top-10/" },
		],
	},
	{
		id: "production",
		shortTitle: "Production",
		robot: {
			part: "jetpack",
			need: "I only work on your laptop. Jetpack, please.",
			done: "Jetpack on. I’m ready for real users.",
		},
		title: "Production and system design",
		goal: "Run an AI system that stays up, stays within budget and fails politely.",
		topics: [
			{
				id: "production/api",
				title: "FastAPI services",
				why: "The usual way to put a Python AI system behind an API.",
			},
			{
				id: "production/docker",
				title: "Docker",
				why: "The same build runs on your laptop, in CI and in the cloud.",
			},
			{
				id: "production/queues",
				title: "Queues and background jobs",
				why: "Agent runs last longer than a web request should.",
			},
			{
				id: "production/fallbacks",
				title: "Fallbacks and rate limits",
				why: "Your model provider will have a bad day. Decide what happens then.",
			},
			{
				id: "production/budgets",
				title: "Speed and cost budgets",
				why: "Set a target for each request and measure the slowest ones.",
			},
			{
				id: "production/delivery",
				title: "Safe releases",
				why: "Try prompts and models on staging or a few users first.",
			},
		],
		project: {
			id: "production/project",
			flagship: true,
			buildsOn: "Everything: RAG from 4, the agent from 6, MCP from 7 and evals from 8.",
			tasks: [
				{
					id: "production/task-design",
					title: "Write the design first",
					detail:
						"One page with a diagram, targets for speed and cost, and what happens when each part fails.",
				},
				{
					id: "production/task-policy",
					title: "Answer policy questions",
					detail: "Use your RAG pipeline on the store's policies, with citations.",
				},
				{
					id: "production/task-orders",
					title: "Look up real orders",
					detail: "Connect to the ERP through your MCP server, as the signed-in customer.",
				},
				{
					id: "production/task-refunds",
					title: "Propose refunds",
					detail: "The agent suggests, a person approves, and a retry never pays twice.",
				},
				{
					id: "production/task-dashboard",
					title: "Build the dashboard",
					detail: "A TypeScript app showing conversations, approvals, traces and cost.",
				},
				{
					id: "production/task-launch",
					title: "Launch it",
					detail:
						"Deploy with rate limits, a fallback model, and evals that run before each release.",
				},
			],
			title: "Support Ops Agent",
			why: "A support agent for the ERP that answers, looks up orders and proposes refunds.",
			doneWhen: [
				"Policy answers cite their source and order data comes through MCP",
				"A person approves every refund",
				"The live demo has traces, eval scores and a cost per conversation",
			],
		},
		questions: [
			"Design a support agent for a million users.",
			"Your model provider goes down. What do users see?",
			"Where would you cache, and what could go wrong?",
		],
		tools: [
			{ name: "Kubernetes", when: "A platform team runs many services at scale." },
			{ name: "Redis", when: "You need fast shared caching, limits or simple queues." },
			{ name: "Kafka", when: "Many systems read the same large stream of events." },
			{ name: "vLLM", when: "You serve open models yourself on GPUs." },
			{ name: "Modal", when: "You need GPUs now and then without managing servers." },
			{ name: "AWS Bedrock", when: "A company needs models inside its AWS account." },
		],
		links: [
			{ label: "FastAPI docs", url: "https://fastapi.tiangolo.com/" },
			{ label: "Docker: get started", url: "https://docs.docker.com/get-started/" },
		],
	},
	{
		id: "interviews",
		shortTitle: "Interviews",
		robot: {
			part: "bow tie",
			need: "I can’t go to an interview without a bow tie.",
			done: "Bow tie on. Let’s go and get hired.",
		},
		title: "Showing your work",
		goal: "Explain what you built, why you built it that way and what you'd change.",
		topics: [
			{
				id: "interviews/case-studies",
				title: "Case studies",
				why: "Problem, choices, numbers, and what went wrong.",
			},
			{
				id: "interviews/demos",
				title: "Short demo videos",
				why: "Many people will watch two minutes. Few will clone a repo.",
			},
			{
				id: "interviews/design",
				title: "Design walkthroughs",
				why: "Practise drawing a system while explaining the trade-offs.",
			},
			{
				id: "interviews/failures",
				title: "Failure stories",
				why: "What broke and how you found it says more than what worked.",
			},
			{
				id: "interviews/profile",
				title: "GitHub profile",
				why: "Pin the flagships and make each README start with the result.",
			},
		],
		project: {
			id: "interviews/project",
			buildsOn: "Both flagships are the material.",
			tasks: [
				{
					id: "interviews/task-write-ups",
					title: "Write two case studies",
					detail: "One page per flagship: the problem, choices, numbers and what failed.",
				},
				{
					id: "interviews/task-videos",
					title: "Record two demos",
					detail: "Two minutes each, starting with the result.",
				},
				{
					id: "interviews/task-deep-dive",
					title: "Do a project deep dive",
					detail: "Explain a flagship for twenty minutes while someone asks why at every step.",
				},
				{
					id: "interviews/task-system-design",
					title: "Do a system design round",
					detail: "Design an AI product you haven't built, out loud, with a diagram.",
				},
			],
			title: "Mock interviews",
			why: "Three full rounds: system design, project deep dive and live debugging.",
			doneWhen: [
				"You explain both flagships without notes",
				"You name the weakest part of each project before being asked",
				"Every tool choice comes with one alternative and a reason",
			],
		},
		questions: [
			"Walk me through your best project.",
			"What would you do differently with more time?",
			"Which part did AI write, and how did you check it?",
		],
		tools: [
			{ name: "Excalidraw", when: "You want quick sketches in a live interview." },
			{ name: "Mermaid", when: "You want diagrams that live in a README." },
		],
		links: [
			{ label: "roadmap.sh: AI engineer projects", url: "https://roadmap.sh/ai-engineer/projects" },
			{ label: "System design primer", url: "https://github.com/donnemartin/system-design-primer" },
		],
	},
];

/** Everything that can be ticked in a stage, in the order it's shown. */
export function stageItems(stage: Stage): Array<{ id: string; title: string }> {
	return [
		...stage.topics,
		...stage.project.tasks,
		stage.project,
		{ id: `${stage.id}/explained`, title: "Explain it" },
	];
}

export const itemIds: ReadonlySet<string> = new Set(
	stages.flatMap((stage) => stageItems(stage).map((item) => item.id)),
);

export const stageIds: ReadonlySet<string> = new Set(stages.map((stage) => stage.id));

export const NOTE_MAX_LENGTH = 5000;
