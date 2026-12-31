import { Link } from "wouter";
import { stages } from "../../shared/roadmap.ts";
import { Companion } from "../Shell.tsx";
import { allItems, itemPath, stageOf, useTracker } from "../tracker.ts";

export function Overview() {
	const { account, completed, next, progress, viewingOwn, showOwner, setShowOwner } = useTracker();
	const nextStage = next && stageOf(next.id);
	return (
		<>
			<div className="overview-top">
				<div>
					<h1 tabIndex={-1}>{viewingOwn ? "Build your robot" : "Ritesh is building a robot"}</h1>
					<p className="lead">
						Every module you finish adds a part. {completed.size} of {allItems.length} steps done.
					</p>
					{next && nextStage && (
						<div className="up-next">
							<p>
								Next in {nextStage.shortTitle}
								<strong>{next.title}</strong>
							</p>
							<Link href={itemPath(next.id)} className="button">
								{completed.size ? "Continue" : "Start"}
							</Link>
						</div>
					)}
					{!account && (
						<p>
							<a href="/auth/login">Sign in with GitHub</a> to build your own.
						</p>
					)}
					{account && !account.isOwner && (
						<button type="button" className="link" onClick={() => setShowOwner(!showOwner)}>
							{showOwner ? "Show my robot" : "Show Ritesh’s robot"}
						</button>
					)}
				</div>
				<Companion />
			</div>
			<h2>All ten modules</h2>
			<ol className="module-list">
				{stages.map((stage, index) => {
					const amount = progress.get(stage.id) ?? 0;
					return (
						<li key={stage.id} className={`tone-${index % 5}`}>
							<Link href={`/learn/${stage.id}`}>
								<span className="number">{index + 1}</span>
								<span>
									<strong>{stage.title}</strong>
									<span className="soft">Build: {stage.project.title}</span>
								</span>
								<span className="bar">
									<span style={{ transform: `scaleX(${amount})` }} />
								</span>
								<span className="percent">{Math.round(amount * 100)}%</span>
							</Link>
						</li>
					);
				})}
			</ol>
		</>
	);
}
