import {useCurrentFrame} from 'remotion';
import {SCENES, SceneId} from '../timeline';

/** Frames a scene starts rendering before its official boundary (for its entrance transition). */
export const PRE: Record<SceneId, number> = {s01: 0, s02: 14, s03: 8, s04: 0, s05: 0, s06: 0, s07: 0};

/** Absolute (whole-film) frame inside a scene's Sequence. */
export const useAbsFrame = (id: SceneId) => useCurrentFrame() + SCENES[id].from - PRE[id];
