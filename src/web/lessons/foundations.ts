import type { Lessons } from "./types.ts";

export const foundations: Lessons = {
	"python/uv": {
		body: [
			"`uv` creates projects, installs Python itself, adds packages and writes a lockfile. If you know TypeScript, it's npm and nvm in one tool, and `uvx` is its `npx`.",
			"`pyproject.toml` lists what you asked for, like `package.json`. `uv.lock` records the exact versions you got. Commit both. The `.venv` folder is your `node_modules`, so leave it out of git.",
		],
		code: {
			language: "shell",
			text: "uv init market-weather-cli\ncd market-weather-cli\nuv add httpx pydantic\nuv add --dev pytest\nuv run pytest",
		},
		trap: "Running plain `python` uses whatever Python your computer finds first. `uv run` always uses the project's own.",
		task: "Create a project, add `httpx`, delete `.venv`, then get it back with one command. Which file made that possible?",
	},
	"python/typing": {
		body: [
			"Type hints look like TypeScript, but nothing checks them unless you run a type checker such as Pyright or mypy. Python carries on happily when they're wrong.",
			"That makes them documentation your editor can use, plus a check you add to CI. They don't protect you from bad data arriving at runtime.",
		],
		code: {
			language: "python",
			text: 'def average(prices: list[float]) -> float | None:\n    if not prices:\n        return None\n    return sum(prices) / len(prices)\n\naverage("oops")  # A type checker complains. Python only fails inside sum().',
		},
		trap: "Reaching for `Any` turns checking off for everything it touches, just like `any` in TypeScript.",
		task: "Write a function with a wrong call in it. Run it with Python, then run Pyright. Compare what each one tells you.",
	},
	"python/pydantic": {
		body: [
			"Pydantic checks data while the program runs. You describe the shape as a class, and it either gives you a valid object or raises an error that names the bad field.",
			"Use it wherever data crosses into your program: API responses, config, user input and model output. Inside your own code, plain types are enough.",
		],
		code: {
			language: "python",
			text: 'from pydantic import BaseModel, Field\n\nclass Quote(BaseModel):\n    ticker: str\n    price: float = Field(gt=0)\n\nQuote.model_validate({"ticker": "ACME", "price": "12.5"})  # price becomes 12.5\nQuote.model_validate({"ticker": "ACME", "price": -1})     # ValidationError',
		},
		trap: 'By default Pydantic converts values, so the text "12.5" becomes a number. Turn on strict mode when that would hide a problem.',
		task: 'Predict which of these pass for a `float` field: `"3"`, `"three"`, `None`, `True`. Then check.',
	},
	"python/httpx": {
		body: [
			"Every network call can be slow, fail, or succeed without you hearing back. A timeout decides how long you'll wait. A retry decides whether to ask again.",
			"Only retry problems that might fix themselves: timeouts, 429 and most 5xx errors. Wait longer each time and add some randomness, so a thousand clients don't all return at the same moment.",
		],
		code: {
			language: "python",
			text: 'import httpx\n\nwith httpx.Client(timeout=5.0) as client:\n    response = client.get(url, params={"latitude": 52.5})\n    response.raise_for_status()  # Without this, a 500 looks like success\n    data = response.json()',
		},
		trap: "Retrying a request that changes something, like a payment, can do it twice. Only do that with an idempotency key.",
		task: "Call an address that never answers, first with a 1 second timeout and then with none. What would a user see in each case?",
	},
	"python/async": {
		body: [
			"`asyncio` lets one thread wait for many things at once. It's the same event loop idea you know from JavaScript, except that you start the loop yourself.",
			"It helps when the time goes on waiting, such as ten API calls. It doesn't help when the time goes on calculating, because there's still only one thread doing the work.",
		],
		code: {
			language: "python",
			text: "import asyncio\n\nasync def main():\n    async with asyncio.TaskGroup() as group:\n        weather = group.create_task(fetch_weather())\n        stocks = group.create_task(fetch_stocks())\n    print(weather.result(), stocks.result())\n\nasyncio.run(main())",
		},
		trap: "One blocking call, like `time.sleep` or a non-async library, freezes every other task until it finishes.",
		task: "Fetch five cities one after another, then all together. Time both and explain the difference.",
	},
	"python/pytest": {
		body: [
			"A pytest test is a function that starts with `test_` and uses plain `assert`. Fixtures set up what a test needs, and are passed in by name.",
			"Your tests shouldn't touch the real network. Replace the transport with a fake that returns what you choose, including the failures you can't cause on demand.",
		],
		code: {
			language: "python",
			text: 'import httpx\n\ndef test_server_error_is_reported():\n    transport = httpx.MockTransport(lambda request: httpx.Response(500))\n    client = httpx.Client(transport=transport)\n\n    response = client.get("https://example.com")\n\n    assert response.status_code == 500',
		},
		trap: "If you replace your own function with a fake, you only test the fake. Replace the network and run everything else for real.",
		task: "Write a test for a response with a missing field before you write the code that handles it.",
	},
	"llm/tokens": {
		body: [
			"A model doesn't read letters or words. It reads tokens, which are common chunks of text. In English a token is roughly four characters, but code, numbers and other languages split differently.",
			"Tokens are the unit for everything: the price, the speed, and the context window, which is the most the model can consider at once. Your instructions, the chat history, documents and the answer all share it.",
		],
		code: {
			language: "text",
			text: "Cost of one call =\n    input tokens  x input price\n  + output tokens x output price   (output usually costs several times more)",
		},
		trap: "A long chat resends its whole history on every turn, so each message costs more than the one before.",
		task: "Paste an English paragraph, some JSON and a sentence in another language into a tokenizer. Guess the order from cheapest to dearest first.",
	},
	"llm/sampling": {
		body: [
			"A model produces a probability for every possible next token. Sampling is how one gets picked. Then the process repeats with that token added.",
			"Temperature changes how adventurous the pick is. Near zero it almost always takes the most likely token. Higher values give unlikely ones more of a chance.",
			"Some newer reasoning models ignore or fix this setting, so check the docs for the one you use.",
		],
		trap: "Temperature zero doesn't mean correct, and it doesn't guarantee identical answers. It only means less variety.",
		task: "Ask a local model for a startup name ten times at temperature 0, then ten times at 1. Count the different answers.",
	},
	"llm/training": {
		body: [
			"Training sets the model's internal numbers, called weights, using a huge amount of text. Inference uses those fixed numbers to answer you. Sending a message doesn't change them.",
			"So a model knows nothing about your company or yesterday's news unless you include it. Everything you'll build here, including RAG, tools and memory, is a way of putting the right text in front of a model that can't learn from you.",
		],
		trap: "“The model remembers me” means that an app saved some text and sent it again.",
		task: "Ask a local model about something that happened this month. Then paste in a short article about it and ask again.",
	},
	"llm/prompts": {
		body: [
			"Write a prompt like a brief for a capable new colleague: the goal, the material, the rules, and what a good answer looks like. One or two examples often help more than another paragraph of instructions.",
			"Keep instructions and data clearly apart, for example with tags. It helps the model follow you, and it makes the prompt easier to maintain.",
		],
		code: {
			language: "text",
			text: "Summarise the report for a busy shop owner.\nUse at most three sentences. Only use facts from the report.\nIf a number is missing, say so.\n\n<report>\n...\n</report>",
		},
		trap: "Tags organise a prompt but don't secure it. Text inside them can still influence the model.",
		task: "Improve one weak prompt with a single change at a time. Keep the change only if it helps on five different inputs.",
	},
	"llm/structured": {
		body: [
			"Code can't use “Sure! Here's your JSON”. Structured output makes the model fill in a schema you supply, and many providers can enforce the shape while it's generating.",
			"A valid shape isn't a true answer. The field may be a number and still be the wrong number, so validate the shape first and then check the values.",
		],
		code: {
			language: "python",
			text: 'from ollama import chat\nfrom pydantic import BaseModel\n\nclass City(BaseModel):\n    name: str\n    country: str\n\nresponse = chat(\n    model="qwen3.5:9b",\n    messages=[{"role": "user", "content": "Where is the Brandenburg Gate?"}],\n    format=City.model_json_schema(),\n)\ncity = City.model_validate_json(response.message.content)',
		},
		trap: "If every field is required, the model has to invent something when the answer is missing. Allow `None`.",
		task: "Ask for a field that the text doesn't contain, once as required and once as optional. Compare the results.",
	},
	"llm/streaming": {
		body: [
			"Streaming sends the answer as it's written. The total time stays the same, but people start reading almost at once. Time to first token is the number they feel.",
			"Prompt caching lets a provider reuse work on the start of a prompt it has seen recently. That's cheaper and faster, but usually only when the beginning matches exactly.",
		],
		trap: "Putting the current time at the top of your prompt changes the start of every request and breaks the cache. Put what changes last.",
		task: "Stream an answer from a local model. Measure the time to the first token and to the last.",
	},
	"llm/choosing": {
		body: [
			"Start from the task, not the leaderboard. Collect a few dozen real inputs, decide what a good answer is, and run the candidates on them.",
			"Then pick the cheapest one that's good enough. Many systems send easy requests to a small model and hard ones to a large one. Keep your code independent of the provider so that you can switch.",
		],
		trap: "Public benchmarks rarely look like your task, and the questions may have been in the training data.",
		task: "Write down the quality, speed, price and privacy you need for the daily briefing before you try any model.",
	},
};
