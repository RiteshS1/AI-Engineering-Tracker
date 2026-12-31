import { useState } from "react";
import { articles, videos } from "../../shared/media.ts";
import { stages } from "../../shared/roadmap.ts";
import { ArticleList, VideoPlayer } from "../Media.tsx";

export function LibraryPage() {
	const [stageId, setStageId] = useState("");
	const matches = (item: { stageId: string }) => !stageId || item.stageId === stageId;
	return (
		<>
			<h1 tabIndex={-1}>Videos and reading</h1>
			<p className="lead">
				{videos.length} videos and {articles.length} articles. Try the lesson first, then come here
				for the part you’re stuck on.
			</p>
			<fieldset className="chips">
				<legend className="visually-hidden">Filter by module</legend>
				<button type="button" aria-pressed={!stageId} onClick={() => setStageId("")}>
					Everything
				</button>
				{stages.map((stage) => (
					<button
						key={stage.id}
						type="button"
						aria-pressed={stage.id === stageId}
						onClick={() => setStageId(stage.id)}
					>
						{stage.shortTitle}
					</button>
				))}
			</fieldset>
			<h2>Watch</h2>
			<div className="video-grid">
				{videos.filter(matches).map((video) => (
					<VideoPlayer key={video.youtubeId} video={video} />
				))}
			</div>
			<h2>Read</h2>
			<ArticleList articles={articles.filter(matches)} />
		</>
	);
}
