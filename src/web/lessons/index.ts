import { action } from "./action.ts";
import { foundations } from "./foundations.ts";
import { knowledge } from "./knowledge.ts";
import { ship } from "./ship.ts";
import type { Lessons } from "./types.ts";

export const lessons: Lessons = { ...foundations, ...knowledge, ...action, ...ship };
