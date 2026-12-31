import { expect, it } from "vite-plus/test";
import { articles, videos } from "../src/shared/media.ts";
import { itemIds, phases, stageItems, stages } from "../src/shared/roadmap.ts";
import { lessons } from "../src/web/lessons/index.ts";

const allIds = stages.flatMap((stage) => stageItems(stage).map((item) => item.id));

it("never repeats an ID, because progress is stored against it", () => {
	expect(itemIds.size).toBe(allIds.length);
	expect(new Set(stages.map((stage) => stage.id)).size).toBe(stages.length);
});

it("puts every module in exactly one phase, in order", () => {
	expect(phases.flatMap((phase) => phase.stageIds)).toEqual(stages.map((stage) => stage.id));
});

it("has a lesson for every topic and no leftovers", () => {
	const topics = stages.flatMap((stage) => stage.topics.map((topic) => topic.id));
	expect(Object.keys(lessons).toSorted()).toEqual(topics.toSorted());
});

it("links every video and article to a real module and lesson", () => {
	for (const item of [...videos, ...articles]) {
		const stage = stages.find((candidate) => candidate.id === item.stageId);
		expect(stage, item.title).toBeDefined();
		if (item.topicId) {
			expect(stage?.topics.map((topic) => topic.id)).toContain(item.topicId);
		}
	}
	expect(new Set(videos.map((video) => video.youtubeId)).size).toBe(videos.length);
	expect(articles.every((article) => article.url.startsWith("https://"))).toBe(true);
});

it.each(stages)("$id is complete", (stage) => {
	expect(Object.values(stage.robot).every(Boolean)).toBe(true);
	expect(stage.topics.length).toBeGreaterThan(3);
	expect(stage.project.doneWhen.length).toBeGreaterThan(2);
	expect(stage.project.tasks.length).toBeGreaterThan(3);
	expect(videos.some((video) => video.stageId === stage.id)).toBe(true);
	expect(articles.some((article) => article.stageId === stage.id)).toBe(true);
	expect(stage.questions).toHaveLength(3);
	expect(stage.tools.length).toBeGreaterThan(1);
	expect(stage.links.every((link) => link.url.startsWith("https://"))).toBe(true);
	expect(stageItems(stage).every((item) => item.id.startsWith(`${stage.id}/`))).toBe(true);
});
