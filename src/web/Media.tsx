import { useState } from "react";
import type { Article, Video } from "../shared/media.ts";

function duration(seconds: number): string {
	const minutes = Math.round(seconds / 60);
	const hours = Math.floor(minutes / 60);
	return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

/** Shows a picture until someone presses play. Only then does anything load from YouTube. */
export function VideoPlayer({ video }: { video: Video }) {
	const [playing, setPlaying] = useState(false);
	return (
		<figure className="video">
			{playing ? (
				<iframe
					src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
					title={video.title}
					allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
					allowFullScreen
				/>
			) : (
				<button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${video.title}`}>
					<img src={`/thumb/${video.youtubeId}`} alt="" loading="lazy" />
					<svg viewBox="0 0 64 64" aria-hidden="true">
						<circle cx="32" cy="32" r="30" />
						<path d="M26 20.5v23l19-11.5Z" />
					</svg>
					<span className="duration">{duration(video.seconds)}</span>
				</button>
			)}
			<figcaption>
				<strong>{video.title}</strong>
				<span>By {video.by}</span>
				<span className="soft">{video.note}</span>
			</figcaption>
		</figure>
	);
}

export function ArticleList({ articles }: { articles: Array<Article> }) {
	return (
		<ul className="articles">
			{articles.map((article) => (
				<li key={article.url}>
					<a href={article.url} target="_blank" rel="noreferrer">
						{article.title}
					</a>
					<span>By {article.by}</span>
					<span className="soft">{article.note}</span>
				</li>
			))}
		</ul>
	);
}
