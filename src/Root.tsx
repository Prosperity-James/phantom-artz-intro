import React from 'react';
import {AbsoluteFill, Composition, Html5Audio, Sequence, staticFile} from 'remotion';
import {loadFonts} from './fonts';
import {DURATION, FPS, HEIGHT, SCENES, SceneId, TAIL, WIDTH} from './timeline';
import {PRE} from './scenes/common';
import {Grain} from './components/brand';
import {Scene01Intro} from './scenes/Scene01Intro';
import {Scene02Artist} from './scenes/Scene02Artist';
import {Scene03Art} from './scenes/Scene03Art';
import {Scene04Sound} from './scenes/Scene04Sound';
import {Scene05Code} from './scenes/Scene05Code';
import {Scene06Stories} from './scenes/Scene06Stories';
import {Scene07Finale} from './scenes/Scene07Finale';

loadFonts();

const SCENE_COMPONENTS: Record<SceneId, React.FC> = {
  s01: Scene01Intro,
  s02: Scene02Artist,
  s03: Scene03Art,
  s04: Scene04Sound,
  s05: Scene05Code,
  s06: Scene06Stories,
  s07: Scene07Finale,
};

const sceneSpan = (id: SceneId) => {
  const s = SCENES[id];
  const from = s.from - PRE[id];
  const dur = Math.min(DURATION, s.to + (id === 's07' ? 0 : TAIL)) - from;
  return {from, dur};
};

export const Main: React.FC<{withAudio?: boolean}> = ({withAudio = true}) => (
  <AbsoluteFill style={{background: '#0A0A08'}}>
    {(Object.keys(SCENES) as SceneId[]).map((id) => {
      const {from, dur} = sceneSpan(id);
      const C = SCENE_COMPONENTS[id];
      return (
        <Sequence key={id} from={from} durationInFrames={dur} name={id}>
          <C />
        </Sequence>
      );
    })}
    <Grain opacity={0.08} />
    {withAudio ? <Html5Audio src={staticFile('audio/mix.wav')} /> : null}
  </AbsoluteFill>
);

/** A single scene on its own (for drafts / review). */
const SingleScene: React.FC<{id: SceneId}> = ({id}) => {
  const C = SCENE_COMPONENTS[id];
  return (
    <AbsoluteFill style={{background: '#0A0A08'}}>
      <C />
      <Grain opacity={0.08} />
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PhantomIntro" component={Main} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withAudio: true}} />
    {(Object.keys(SCENES) as SceneId[]).map((id, i) => (
      <Composition
        key={id}
        id={`Scene0${i + 1}`}
        component={SingleScene}
        durationInFrames={sceneSpan(id).dur}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{id}}
      />
    ))}
  </>
);
