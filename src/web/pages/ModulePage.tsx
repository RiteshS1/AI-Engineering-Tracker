import { useState } from "react";
import { Link, Redirect } from "wouter";
import { articles, videos } from "../../shared/media.ts";
import type { Stage, Topic } from "../../shared/roadmap.ts";
import { NOTE_MAX_LENGTH, stages } from "../../shared/roadmap.ts";
import { Check, Item } from "../Item.tsx";
import { lessons } from "../lessons/index.ts";
import { ArticleList, VideoPlayer } from "../Media.tsx";
import { CodeBlock, Text } from "../Text.tsx";
import { useTracker } from "../tracker.ts";

function ModuleHome({ stage }: { stage: Stage }) {
	const intro = videos.find((video) => video.stageId === stage.id && !video.topicId);
	const { completed } = useTracker();
	return (
		<>
			<h1 tabIndex={-1}>{stage.title}</h1>
			<p className="lead">{stage.goal}</p>
			<h2>Lessons</h2>
			<ol className="lesson-list">
				{stage.topics.map((topic) => (
					<li key={topic.id} className={completed.has(topic.id) ? "done" : undefined}>
						<Link href={`/learn/${topic.id}`}>
							<Check />
							<span>
								<strong>{topic.title}</strong>
								<span className="soft">{topic.why}</span>
							</span>
						</Link>
					</li>
				))}
			</ol>
			<section className="project-callout">
				<h2>Then build: {stage.project.title}</h2>
				<p>{stage.project.why}</p>
				<ol>
					{stage.project.tasks.map((task) => (
						<li key={task.id}>{task.title}</li>
					))}
				</ol>
				<Link href={`/learn/${stage.id}/project`} className="button">
					Open the project
				</Link>
			</section>
			{intro && (
				<>
					<h2>Want an overview first?</h2>
					<VideoPlayer video={intro} />
				</>
			)}
		</>
	);
}

function DoneButton({ id }: { id: string }) {
	const { completed, toggle } = useTracker();
	const done = completed.has(id);
	if (!toggle) {
		return null;
	}
	return (
		<button
			type="button"
			className={done ? "button done-button done" : "button done-button"}
			aria-pressed={done}
			onClick={() => toggle(id, !done)}
		>
			<Check />
			{done ? "Done" : "Mark as done"}
		</button>
	);
}

function LessonPage({ topic }: { topic: Topic }) {
	const lesson = lessons[topic.id];
	const topicVideos = videos.filter((video) => video.topicId === topic.id);
	const topicArticles = articles.filter((article) => article.topicId === topic.id);
	return (
		<>
			<h1 tabIndex={-1}>{topic.title}</h1>
			<p className="lead">{topic.why}</p>
			{lesson && (
				<div className="prose">
					{lesson.body.map((paragraph) => (
						<p key={paragraph}>
							<Text>{paragraph}</Text>
						</p>
					))}
					{lesson.code && <CodeBlock {...lesson.code} />}
					<h2>Watch out</h2>
					<p>
						<Text>{lesson.trap}</Text>
					</p>
					<section className="try-it">
						<h2>Try it</h2>
						<p>
							<Text>{lesson.task}</Text>
						</p>
					</section>
				</div>
			)}
			<DoneButton id={topic.id} />
			{topicVideos.length > 0 && <h2>Watch</h2>}
			{topicVideos.map((video) => (
				<VideoPlayer key={video.youtubeId} video={video} />
			))}
			{topicArticles.length > 0 && (
				<>
					<h2>Read</h2>
					<ArticleList articles={topicArticles} />
				</>
			)}
		</>
	);
}

function ProjectPage({ stage }: { stage: Stage }) {
	const { project } = stage;
	return (
		<>
			<h1 tabIndex={-1}>{project.title}</h1>
			<p className="lead">{project.why}</p>
			{project.flagship && (
				<p>This is one of the two flagship projects. Take your time and polish it.</p>
			)}
			<p>
				<strong>Builds on:</strong> {project.buildsOn}
			</p>
			<h2>Build it in this order</h2>
			{project.tasks.map((task) => (
				<Item key={task.id} id={task.id} title={task.title}>
					{task.detail}
				</Item>
			))}
			<h2>It’s finished when</h2>
			<ul className="bullets">
				{project.doneWhen.map((condition) => (
					<li key={condition}>{condition}</li>
				))}
				<li>It runs from its README, on its own public GitHub repo</li>
			</ul>
			<Item id={project.id} title="All of that is true" />
		</>
	);
}

function QuestionsPage({ stage }: { stage: Stage }) {
	const [index, setIndex] = useState(0);
	const { questions } = stage;
	return (
		<>
			<h1 tabIndex={-1}>Interview questions</h1>
			<p className="lead">Answer out loud before you look anything up.</p>
			<div className="question">
				<p>
					Question {index + 1} of {questions.length}
				</p>
				<p className="question-text" key={index} aria-live="polite">
					{questions[index]}
				</p>
				<button
					type="button"
					className="button quiet"
					onClick={() => setIndex((index + 1) % questions.length)}
				>
					Next question
				</button>
			</div>
			<Item id={`${stage.id}/explained`} title="I can answer these without notes" />
		</>
	);
}

function ResourcesPage({ stage }: { stage: Stage }) {
	const [tool, setTool] = useState(stage.tools[0]);
	return (
		<>
			<h1 tabIndex={-1}>Videos, reading and tools</h1>
			<p className="lead">Try the lesson first, then use these for the part you’re stuck on.</p>
			<h2>Watch</h2>
			<div className="video-grid">
				{videos
					.filter((video) => video.stageId === stage.id)
					.map((video) => (
						<VideoPlayer key={video.youtubeId} video={video} />
					))}
			</div>
			<h2>Read</h2>
			<ArticleList articles={articles.filter((article) => article.stageId === stage.id)} />
			<h2>Tools to know</h2>
			<p>You don’t need to learn these now. Know when you’d pick each one.</p>
			<div className="chips">
				{stage.tools.map((candidate) => (
					<button
						key={candidate.name}
						type="button"
						aria-pressed={candidate === tool}
						onClick={() => setTool(candidate)}
					>
						{candidate.name}
					</button>
				))}
			</div>
			<p className="answer" key={tool?.name} aria-live="polite">
				<strong>Pick {tool?.name} when:</strong> {tool?.when}
			</p>
			<h2>Official docs</h2>
			<ul className="bullets">
				{stage.links.map((link) => (
					<li key={link.url}>
						<a href={link.url} target="_blank" rel="noreferrer">
							{link.label}
						</a>
					</li>
				))}
			</ul>
		</>
	);
}

function NotesPage({ stage }: { stage: Stage }) {
	const { note, editNote, saveNote } = useTracker();
	const { value, saved, saving } = note(stage.id);
	const unchanged = value === saved;
	return (
		<>
			<h1 tabIndex={-1}>My notes</h1>
			<label className="lead" htmlFor="note">
				Only you can see these. Write down what broke and how you fixed it.
			</label>
			<textarea
				id="note"
				rows={14}
				maxLength={NOTE_MAX_LENGTH}
				value={value}
				onChange={(event) => editNote(stage.id, event.target.value)}
			/>
			<button
				type="button"
				className="button"
				disabled={saving || unchanged}
				onClick={() => void saveNote(stage.id)}
			>
				{saving ? "Saving…" : unchanged ? "Saved" : "Save notes"}
			</button>
		</>
	);
}

/** Lessons, then the project, then the questions, then the next module. */
function Pager({ stage, page }: { stage: Stage; page: string }) {
	const following = stages[stages.indexOf(stage) + 1];
	const base = `/learn/${stage.id}`;
	const order = [
		{ to: base, title: stage.shortTitle },
		...stage.topics.map((topic) => ({ to: `/learn/${topic.id}`, title: topic.title })),
		{ to: `${base}/project`, title: stage.project.title },
		{ to: `${base}/questions`, title: "Interview questions" },
		...(following ? [{ to: `/learn/${following.id}`, title: following.title }] : []),
	];
	const index = order.findIndex((entry) => entry.to === (page ? `${base}/${page}` : base));
	const previous = order[index - 1];
	const next = index === -1 ? undefined : order[index + 1];
	return (
		<nav className="pager" aria-label="Previous and next page">
			{previous && (
				<Link href={previous.to}>
					<span className="soft">Previous</span>
					{previous.title}
				</Link>
			)}
			{next && (
				<Link href={next.to} className="forward">
					<span className="soft">Next</span>
					{next.title}
				</Link>
			)}
		</nav>
	);
}

export function ModulePage({ stage, page = "" }: { stage: Stage; page: string | undefined }) {
	const { account, viewingOwn } = useTracker();
	const topic = stage.topics.find((candidate) => candidate.id === `${stage.id}/${page}`);
	const views: Record<string, () => React.ReactNode> = {
		"": () => <ModuleHome stage={stage} />,
		project: () => <ProjectPage stage={stage} />,
		questions: () => <QuestionsPage stage={stage} />,
		resources: () => <ResourcesPage stage={stage} />,
		...(viewingOwn && { notes: () => <NotesPage stage={stage} /> }),
	};
	const view = topic ? () => <LessonPage topic={topic} /> : views[page];
	if (!view) {
		return <Redirect to={`/learn/${stage.id}`} />;
	}
	return (
		<article>
			<p className="crumb">
				Module {stages.indexOf(stage) + 1}
				{page && (
					<>
						: <Link href={`/learn/${stage.id}`}>{stage.title}</Link>
					</>
				)}
			</p>
			{view()}
			{!account && (
				<p className="invite">
					<a href="/auth/login">Sign in with GitHub</a> to tick things off and keep notes.
				</p>
			)}
			<Pager stage={stage} page={page} />
		</article>
	);
}
