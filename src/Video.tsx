import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {manifest} from "./manifest";
import {SCENES} from "./scenes";
import {theme} from "./theme";

/* Fonts ship with the repo, so the render never depends on a font CDN. */
const FONT_CSS = `
@font-face {
  font-family: "Film Sans";
  src: url("${staticFile("fonts/NotoSans-Bold.ttf")}") format("truetype");
  font-weight: 700 900;
  font-style: normal;
}
@font-face {
  font-family: "Film Mono";
  src: url("${staticFile("fonts/DejaVuSansMono-Bold.ttf")}") format("truetype");
  font-weight: 700 900;
  font-style: normal;
}
`;

/* One camera for the whole film: the transform is a function of the ABSOLUTE frame, so motion
   carries through every cut instead of resetting per scene. */
const Camera: React.FC<{children: React.ReactNode}> = ({children}) => {
  const abs = useCurrentFrame();
  const scale = 1.045 + Math.sin(abs / 340) * 0.012 + abs * 0.000008;
  const x = Math.sin(abs / 205) * 9;
  const y = Math.cos(abs / 245) * 11;
  return (
    <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) scale(${scale})`}}>{children}</AbsoluteFill>
  );
};

const Fallback: React.FC<{dur: number}> = () => (
  <AbsoluteFill style={{backgroundColor: theme.ink, justifyContent: "center", alignItems: "center"}}>
    <div style={{fontFamily: theme.mono, fontSize: 28, color: theme.muted}}>scene</div>
  </AbsoluteFill>
);

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  let at = 0;
  for (const scene of manifest.scenes) {
    const end = at + scene.frames;
    if (frame >= at && frame < end && scene.caption) {
      const local = frame - at;
      const words = scene.caption.split(" ");
      const shown = Math.min(words.length, Math.ceil((local / (scene.frames * 0.62)) * words.length));
      return (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: "15%",
            pointerEvents: "none",
          }}
        >
          <div style={{...theme.caption, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 14px"}}>
            {words.map((w, i) => (
              <span
                key={i}
                style={{
                  opacity: i < shown ? 1 : 0,
                  color: i === shown - 1 ? theme.teal : "#ffffff",
                  transform: `translateY(${i < shown ? 0 : 8}px)`,
                }}
              >
                {w}
              </span>
            ))}
          </div>
        </AbsoluteFill>
      );
    }
    at = end;
  }
  return null;
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  const p = Math.min(1, frame / Math.max(1, manifest.totalFrames));
  return (
    <div style={{position: "absolute", left: 0, right: 0, bottom: 0, height: 5, background: "rgba(255,255,255,.10)"}}>
      <div style={{width: `${p * 100}%`, height: "100%", background: theme.teal, boxShadow: `0 0 16px ${theme.teal}`}} />
    </div>
  );
};

export const Video: React.FC = () => {
  const [handle] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => {
    const done = () => continueRender(handle);
    Promise.all([
      document.fonts.load('700 40px "Film Sans"'),
      document.fonts.load('700 40px "Film Mono"'),
    ])
      .then(done)
      .catch(done);
  }, [handle]);

  let cursor = 0;
  return (
    <AbsoluteFill style={{backgroundColor: theme.ink}}>
      <style dangerouslySetInnerHTML={{__html: FONT_CSS}} />
      <Camera>
        {manifest.scenes.map((scene) => {
          const from = cursor;
          cursor += scene.frames;
          const Scene = SCENES[scene.id] ?? Fallback;
          return (
            <Sequence key={scene.id} from={from} durationInFrames={scene.frames} name={scene.id}>
              <Scene dur={scene.frames} />
            </Sequence>
          );
        })}
      </Camera>

      {manifest.scenes.map((scene, i) => {
        const from = manifest.scenes.slice(0, i).reduce((a, s) => a + s.frames, 0);
        return (
          <Sequence key={`a-${scene.id}`} from={from} durationInFrames={scene.frames} name={`audio-${scene.id}`}>
            <Audio src={staticFile(`audio/${scene.id}.wav`)} />
          </Sequence>
        );
      })}

      <Captions />
      <Progress />
    </AbsoluteFill>
  );
};
