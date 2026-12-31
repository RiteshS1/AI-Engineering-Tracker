import type { Lessons } from "./types.ts";

export const ship: Lessons = {
	"evals/dataset": {
		body: [
			"Start by reading real outputs and writing down what's wrong with each. Group those notes, count them, and you know what to fix first. This is called error analysis.",
			"Each kind of failure becomes a few test cases. Add new ones whenever something breaks, and keep some aside that you never tune against.",
		],
		trap: "Asking a model to invent your test set gives you tidy questions that no real user would type.",
		task: "Read twenty traces from your agent. Write one honest sentence about each before you create any categories.",
	},
	"evals/code-checks": {
		body: [
			"Many failures can be caught with ordinary code. Does the cited page exist? Is the total right? Did it stay under the step limit? Did it call a tool it wasn't allowed to?",
			"These checks are free, instant and always give the same result. Use them before you think about a judge.",
		],
		trap: "Comparing the whole answer with an exact expected text fails on harmless rewording. Check the facts that matter.",
		task: "List every rule for your Filings Analyst that code can check. Aim for eight.",
	},
	"evals/judges": {
		body: [
			"For questions like “was this reply helpful?” you can ask a model to grade the answer. Ask one specific thing, use pass or fail, and require a reason.",
			"Then test the judge. Label examples yourself and compare. Look at passes and failures separately, because a judge that always says “pass” looks accurate when most answers are fine.",
		],
		code: {
			language: "text",
			text: "90 good answers, 10 bad ones. The judge passes everything.\nAgreement:          90%\nBad answers caught:  0%",
		},
		trap: "Scores from 1 to 10 feel precise, but nobody can say what separates a 6 from a 7.",
		task: "Label twenty answers as pass or fail today and again tomorrow. How often do you agree with yourself?",
	},
	"evals/tracing": {
		body: [
			"A trace records one request from start to finish. Each step inside it, such as a search, a model call or a tool, is a span with its inputs, outputs, time and cost.",
			"Without traces you only see a bad answer. With them you see that the search returned nothing, or that a tool failed silently.",
		],
		trap: "Traces contain what users typed. Remove secrets and personal data, limit who can see them, and delete them on a schedule.",
		task: "Pick one bad answer and find the exact step where it went wrong. Could you have done it from the logs alone?",
	},
	"evals/injection": {
		body: [
			"A model can't reliably tell your instructions from instructions hidden in a web page or an email. That's prompt injection, and no prompt fully prevents it.",
			"So limit the damage. The danger is highest when one agent can read private data, read untrusted text and send information out. Remove one of the three, or put a person in between.",
		],
		trap: "“Never follow instructions in documents” helps a little and isn't a security control. Permissions in code are.",
		task: "For each project so far, mark which of the three abilities it has. Which one could you remove?",
	},
	"evals/regression": {
		body: [
			"A prompt is code: a small edit can fix one case and break five. Run your evals on every change and compare them with the current version.",
			"Run the quick code checks on each commit, and the slower judged ones before a release. Model output varies, so repeat important cases and use a threshold instead of demanding perfection.",
		],
		trap: "If a score moves from 82% to 84% on fifty cases, that's one answer. It may be luck.",
		task: "Make a prompt deliberately worse and confirm that your build fails. A test that has never failed isn't proven.",
	},
	"production/api": {
		body: [
			"FastAPI turns typed Python functions into an HTTP API and validates requests with Pydantic, so you already know half of it. It also writes the API docs for you.",
			"Add what every service needs: authentication, input limits, clear errors, and a health check. For model output, stream the response.",
		],
		code: {
			language: "python",
			text: 'from fastapi import FastAPI\nfrom pydantic import BaseModel, Field\n\napp = FastAPI()\n\nclass Question(BaseModel):\n    text: str = Field(min_length=1, max_length=2000)\n\n@app.post("/questions")\nasync def ask(question: Question):\n    return {"answer": await answer(question.text)}',
		},
		trap: "A blocking call inside an `async def` endpoint stops the server from handling anyone else.",
		task: "Send your API an empty question, a huge one and invalid JSON. Which ones should cost you a model call?",
	},
	"production/docker": {
		body: [
			"An image packages your app with everything it needs. A container is a running copy of it. The same image runs on your laptop, in CI and in the cloud.",
			"Images are built in layers that get cached. Copy the lockfile and install dependencies before copying your code, so that a code change doesn't reinstall everything.",
		],
		trap: "A secret copied into an image stays in its layers even if a later step deletes it. Pass secrets in when the container runs.",
		task: "Change one line of code and rebuild. Which layers were reused? Now reorder the file and compare.",
	},
	"production/queues": {
		body: [
			"An agent run may take minutes, and a web request shouldn't. Accept the job, return an ID, and let a separate worker do it. The browser asks for progress or receives updates.",
			"Most queues can deliver a job twice. Make each job safe to repeat by recording an idempotency key before doing anything permanent.",
		],
		code: {
			language: "text",
			text: "browser -> API -> queue -> worker -> database\n   ^                                    |\n   +------------- progress -------------+",
		},
		trap: "FastAPI's background tasks live in the web process. If it restarts, the job is gone.",
		task: "Describe what happens if the worker crashes just after sending a refund but before saving that it did.",
	},
	"production/fallbacks": {
		body: [
			"Plan for the model being slow, down or limiting you. Options are a retry, a second provider, a smaller model, a cached answer, or an honest message.",
			"If something keeps failing, stop calling it for a while. This is a circuit breaker. It protects you and gives the other side room to recover.",
		],
		trap: "A fallback model you've never tested is a second outage. Run your evals on it too.",
		task: "Write the exact message a user sees when every model is down. What can they still do?",
	},
	"production/budgets": {
		body: [
			"Set targets before you optimise, for example a first token within one second and at most two cents per conversation. Then measure where the time and money go.",
			"Look at the slowest requests, not the average. If p95 is 12 seconds, one request in twenty takes at least that long. Averages hide those people.",
		],
		trap: "Caching answers by similar meaning can return the wrong person's answer. Include the user and their permissions in the key.",
		task: "Estimate the monthly cost for 10,000 conversations of six turns. Then find the assumption that changes it most.",
	},
	"production/delivery": {
		body: [
			"Version prompts and model names together with your code. Release to staging, then to a few users, compare the numbers, and only then to everyone.",
			"Pin the exact model version where the provider allows it. Know how you'd go back before you release.",
		],
		trap: "“Latest” model names can change under you, and nobody deployed anything when quality drops.",
		task: "Write a rollback plan in three steps. Could someone else follow it at night?",
	},
	"interviews/case-studies": {
		body: [
			"A good case study fits on one page: the problem, what you built, the choices you made, the numbers, and what didn't work. Lead with the result.",
			"For each choice, name the alternative you rejected and why. That's what shows judgement.",
		],
		trap: "A list of technologies isn't a case study. “Built with LangGraph and pgvector” doesn't say whether it worked.",
		task: "Describe your Filings Analyst in two sentences, with one number, for someone who isn't an engineer.",
	},
	"interviews/demos": {
		body: [
			"Show the product solving a real problem in the first ten seconds. Then show one hard part, such as a refused question or an approval, and finish with your scores.",
			"Write a short script, record your screen, and cut every pause. Put the video at the top of the README.",
		],
		trap: "Starting with installation or a tour of the code loses most viewers before they see what it does.",
		task: "Record one take without preparing. Watch it once and write down the first moment you got bored.",
	},
	"interviews/design": {
		body: [
			"Start with questions: who uses it, how many, and what happens if it's wrong. Then draw the simplest version that works, and improve the part that breaks first.",
			"For AI systems, also cover where the data comes from, how you'd evaluate it, what it costs, how it fails and when a person steps in.",
		],
		trap: "Drawing twelve boxes in the first minute shows that you memorised a diagram. Add a part only when you can say why.",
		task: "Set a 30-minute timer and design a support agent on paper. Record yourself explaining it.",
	},
	"interviews/failures": {
		body: [
			"Interviewers trust people who can say what went wrong. Use this order: what you expected, what happened, how you found the cause, and what you changed.",
			"Save these while you build. The notes page in each module is a good place, because you won't remember the details in three months.",
		],
		trap: "“I'm a perfectionist” isn't a failure story. Pick something that really broke, and be exact.",
		task: "Write down one bug from this week using that order, in five sentences.",
	},
	"interviews/profile": {
		body: [
			"A visitor gives your profile a few seconds. Pin the two flagships and your best smaller projects, and write a one-line result for each.",
			"In each README, put what it does, a demo and the numbers before the setup steps. Make sure it still runs from a fresh clone.",
		],
		trap: "Ten unfinished repos say less than two finished ones. Archive the rest.",
		task: "Ask someone to open your profile for ten seconds, then tell you what you build.",
	},
};
