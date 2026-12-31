import { expect, it } from "vite-plus/test";
import { itemIds, stageItems, stages } from "../src/shared/roadmap.ts";

const allIds = stages.flatMap((stage) => stageItems(stage).map((item) => item.id));

it("never repeats an ID, because progress is stored against it", () => {
	expect(itemIds.size).toBe(allIds.length);
	expect(new Set(stages.map((stage) => stage.id)).size).toBe(stages.length);
});

it.each(stages)("$id is complete", (stage) => {
	expect(Object.values(stage.robot).every(Boolean)).toBe(true);
	expect(stage.topics.length).toBeGreaterThan(3);
	expect(stage.project.doneWhen.length).toBeGreaterThan(2);
	expect(stage.questions).toHaveLength(3);
	expect(stage.tools.length).toBeGreaterThan(1);
	expect(stage.links.every((link) => link.url.startsWith("https://"))).toBe(true);
	expect(stageItems(stage).every((item) => item.id.startsWith(`${stage.id}/`))).toBe(true);
});
