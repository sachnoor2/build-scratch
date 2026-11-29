import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {theme} from "./theme";

/* ---------------------------------------------------------------- helpers */

const CL = {extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const};
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], CL);
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

const BASE: Record<string, string> = {
  A: theme.amber,
  T: theme.crimson,
  G: theme.teal,
  C: theme.blue,
};

const Shell: React.FC<{children: React.ReactNode; glow?: string; tint?: string}> = ({
  children,
  glow = theme.teal,
  tint = theme.ink,
}) => (
  <AbsoluteFill style={{backgroundColor: tint, overflow: "hidden"}}>
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 75% at 50% 22%, ${glow}26 0%, transparent 64%), radial-gradient(90% 60% at 50% 50%, transparent 45%, rgba(0,0,0,.72) 100%)`,
      }}
    />
    {children}
  </AbsoluteFill>
);

const Eyebrow: React.FC<{children: React.ReactNode; tone?: string}> = ({children, tone = theme.teal}) => (
  <div
    style={{
      position: "absolute",
      top: 92,
      left: 56,
      fontFamily: theme.mono,
      fontSize: 22,
      letterSpacing: "0.22em",
      textTransform: "uppercase",
      color: tone,
      opacity: 0.92,
    }}
  >
    {children}
  </div>
);

const Tag: React.FC<{
  children: React.ReactNode;
  color?: string;
  style?: React.CSSProperties;
}> = ({children, color = theme.teal, style}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "8px 18px",
      borderRadius: 999,
      border: `2px solid ${color}`,
      color,
      fontFamily: theme.mono,
      fontSize: 26,
      letterSpacing: "0.06em",
      background: `${color}18`,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

/* letters row; hot = [from, to] indices highlighted */
const Seq: React.FC<{
  letters: string;
  size?: number;
  hot?: [number, number] | null;
  gap?: number;
  gapAt?: number;
  dim?: number;
  style?: React.CSSProperties;
}> = ({letters, size = 30, hot = null, gap = 0, gapAt = -1, dim = 1, style}) => (
  <div style={{display: "flex", alignItems: "center", gap: 0, opacity: dim, ...style}}>
    {letters.split("").map((ch, i) => {
      const on = hot ? i >= hot[0] && i < hot[1] : false;
      const spacer = gapAt >= 0 && i === gapAt ? gap : 0;
      return (
        <div key={i} style={{display: "flex", alignItems: "center"}}>
          {spacer > 0 ? <div style={{width: spacer}} /> : null}
          <div
            style={{
              width: size * 0.62,
              height: size * 1.25,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: theme.mono,
              fontSize: size,
              fontWeight: 700,
              color: on ? "#ffffff" : BASE[ch] ?? theme.muted,
              background: on ? `${theme.teal}2e` : "transparent",
              borderRadius: 4,
              textShadow: on ? `0 0 18px ${theme.teal}` : "none",
            }}
          >
            {ch}
          </div>
        </div>
      );
    })}
  </div>
);

const Helix: React.FC<{
  phase: number;
  w?: number;
  h?: number;
  amp?: number;
  thick?: number;
  gap?: number;
  cut?: boolean;
}> = ({phase, w = 720, h = 1280, amp = 118, thick = 9, gap = 0, cut = false}) => {
  const cx = w / 2;
  const x1 = (y: number) => cx + Math.sin(y / 112 + phase) * amp;
  const x2 = (y: number) => cx + Math.sin(y / 112 + phase + Math.PI) * amp;
  const path = (fn: (y: number) => number) => {
    let d = "";
    for (let y = -60; y <= h + 60; y += 9) d += `${y === -60 ? "M" : "L"}${fn(y).toFixed(1)},${y} `;
    return d;
  };
  const rungs: React.ReactNode[] = [];
  for (let y = 0; y <= h; y += 30) {
    const depth = (Math.sin(y / 112 + phase) + 1) / 2;
    rungs.push(
      <line
        key={y}
        x1={x1(y)}
        y1={y}
        x2={x2(y)}
        y2={y}
        stroke={depth > 0.5 ? theme.amber : theme.blue}
        strokeWidth={2 + depth * 3}
        opacity={0.18 + depth * 0.5}
      />,
    );
  }
  const cutY = h * 0.5;
  return (
    <svg width={w} height={h} style={{position: "absolute", inset: 0}}>
      {rungs}
      <path d={path(x1)} stroke={theme.teal} strokeWidth={thick} fill="none" strokeLinecap="round" />
      <path d={path(x2)} stroke={theme.amber} strokeWidth={thick} fill="none" strokeLinecap="round" />
      {gap > 0 ? (
        <>
          <rect x={0} y={cutY - gap} width={w} height={gap * 2} fill={theme.ink} opacity={0.94} />
          <line x1={0} y1={cutY - gap} x2={w} y2={cutY - gap} stroke={theme.crimson} strokeWidth={3} opacity={0.9} />
          <line x1={0} y1={cutY + gap} x2={w} y2={cutY + gap} stroke={theme.crimson} strokeWidth={3} opacity={0.9} />
        </>
      ) : null}
      {cut ? <circle cx={cx} cy={cutY} r={10 + 40 * gap / 120} fill={theme.crimson} opacity={0.35} /> : null}
    </svg>
  );
};

const Bar: React.FC<{
  value: number;
  color?: string;
  h?: number;
  marker?: number;
  label?: string;
}> = ({value, color = theme.teal, h = 26, marker, label}) => (
  <div style={{width: "100%"}}>
    <div
      style={{
        width: "100%",
        height: h,
        borderRadius: h,
        background: "rgba(255,255,255,.09)",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          height: "100%",
          borderRadius: h,
          background: `linear-gradient(90deg, ${color}, ${color}cc)`,
          boxShadow: `0 0 28px ${color}66`,
        }}
      />
      {marker !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: `${marker * 100}%`,
            top: -10,
            bottom: -10,
            width: 3,
            background: "#ffffff",
            opacity: 0.75,
          }}
        />
      ) : null}
    </div>
    {label ? (
      <div style={{fontFamily: theme.mono, fontSize: 22, color: theme.muted, marginTop: 10}}>{label}</div>
    ) : null}
  </div>
);

/* ------------------------------------------------------------------ scenes */

const Hook: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const phase = 0.3 + f * 0.045;
  const gap = ease(ramp(f, dur * 0.5, dur * 0.68)) * 46;
  const big = 1 + f * 0.0012;
  return (
    <Shell glow={theme.teal}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: theme.mono,
          fontSize: 72,
          fontWeight: 700,
          letterSpacing: "-0.06em",
          color: theme.teal,
          opacity: 0.09,
          transform: `scale(${big})`,
          whiteSpace: "nowrap",
        }}
      >
        3,000,000,000
      </div>
      <Helix phase={phase} gap={gap} cut={gap > 2} />
      <div
        style={{
          position: "absolute",
          top: 170,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: theme.sans,
          fontWeight: 900,
          fontSize: 54,
          color: theme.paper,
          letterSpacing: "-0.02em",
          opacity: ease(ramp(f, 4, 22)),
          transform: `translateY(${(1 - ease(ramp(f, 4, 22))) * 20}px)`,
        }}
      >
        ek protein. do blades.
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 430,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: ease(ramp(f, 26, 46)),
        }}
      >
        <Tag color={theme.crimson}>cut site · 3 bp from PAM</Tag>
      </div>
    </Shell>
  );
};

const Setup: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const phageY = interpolate(f, [0, 34], [-150, 205], CL);
  const inject = ramp(f, 34, 52);
  const insert = ease(ramp(f, 52, 78));
  const spacers = [theme.blue, theme.amber, theme.teal, theme.crimson];
  return (
    <Shell glow={theme.blue}>
      <Eyebrow tone={theme.blue}>origin · bacteria</Eyebrow>

      {/* bacterial cell */}
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top: 520,
          height: 420,
          borderRadius: "46% / 60%",
          border: `3px solid ${theme.blue}88`,
          background: `radial-gradient(60% 60% at 40% 30%, ${theme.blue}22, transparent 70%)`,
          boxShadow: `0 0 80px ${theme.blue}22`,
        }}
      />

      {/* CRISPR array inside */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 690,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <React.Fragment key={i}>
            <div
              style={{
                width: 26,
                height: 26,
                transform: "rotate(45deg)",
                background: theme.muted,
                opacity: 0.85,
              }}
            />
            <div
              style={{
                width: 64,
                height: 26,
                borderRadius: 4,
                background: spacers[i],
                opacity: 0.9,
              }}
            />
          </React.Fragment>
        ))}
        <div
          style={{
            width: 26,
            height: 26,
            transform: "rotate(45deg)",
            background: theme.muted,
            opacity: 0.85,
          }}
        />
        <div
          style={{
            width: 64 * insert,
            height: 26,
            borderRadius: 4,
            background: theme.green,
            boxShadow: `0 0 26px ${theme.green}`,
            opacity: insert,
            marginLeft: 10,
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 770,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: theme.mono,
          fontSize: 24,
          color: theme.muted,
          opacity: ease(ramp(f, 60, 80)),
        }}
      >
        repeat — spacer — repeat — spacer
      </div>

      {/* phage */}
      <svg width={720} height={1280} style={{position: "absolute", inset: 0}}>
        <g transform={`translate(360 ${phageY})`}>
          <polygon points="0,-64 56,-32 56,32 0,64 -56,32 -56,-32" fill={theme.crimson} opacity={0.9} />
          <rect x={-10} y={64} width={20} height={90} fill={theme.crimson} opacity={0.8} />
          <line x1={0} y1={154} x2={0} y2={154 + 120 * inject} stroke={theme.crimson} strokeWidth={5} opacity={0.85} />
          <circle cx={0} cy={0} r={16} fill={theme.ink} opacity={0.6} />
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 425,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: theme.sans,
          fontSize: 40,
          fontWeight: 800,
          color: theme.paper,
          opacity: ease(ramp(f, 8, 26)),
        }}
      >
        virus aaya — yaad save hui
      </div>
      <div style={{position: "absolute", bottom: 300, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: ease(ramp(f, dur * 0.55, dur * 0.75))}}>
        <Tag color={theme.green}>new spacer = vaccine for DNA</Tag>
      </div>
    </Shell>
  );
};

const Guide: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const letters = "ATGCGTACCTGATCGGATCCAGTACGTAGCTAGCATTAGCGGATCCAGTACGTAGCTAGCAT";
  const size = 28;
  const cell = size * 0.62;
  const travel = ease(ramp(f, 4, dur - 14));
  const w = 11 + Math.round(travel * 18);
  const shift = w * cell - (360 - 10 * cell);
  const pam = ease(ramp(f, 10, 26));
  return (
    <Shell glow={theme.teal}>
      <Eyebrow>mechanism · address</Eyebrow>
      <div style={{position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
        <div style={{width: 720, overflow: "hidden", position: "relative", height: 64}}>
          <div style={{transform: `translateX(${-shift}px)`, display: "flex", position: "relative"}}>
            <div
              style={{
                position: "absolute",
                top: -8,
                bottom: -8,
                left: w * cell - 4,
                width: 20 * cell + 8,
                border: `3px solid ${theme.teal}`,
                borderRadius: 8,
                boxShadow: `0 0 34px ${theme.teal}66`,
                background: `${theme.teal}12`,
              }}
            />
            <Seq letters={letters} size={size} hot={[w, w + 20]} />
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 232,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 16,
          opacity: ease(ramp(f, 2, 18)),
        }}
      >
        <Tag>guide RNA</Tag>
        <div
          style={{
            width: 20 * cell,
            height: 16,
            borderRadius: 8,
            background: `linear-gradient(90deg, ${theme.teal}, ${theme.blue})`,
            boxShadow: `0 0 30px ${theme.teal}77`,
          }}
        />
        <div style={{fontFamily: theme.mono, fontSize: 26, color: theme.paper}}>20</div>
      </div>

      <div style={{position: "absolute", top: 430, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: pam}}>
        <Tag color={theme.amber}>PAM · NGG</Tag>
        <Tag color={theme.muted}>Cas9 first looks for PAM</Tag>
      </div>

      <div
        style={{
          position: "absolute",
          top: 600,
          left: 60,
          right: 60,
          textAlign: "center",
          fontFamily: theme.sans,
          fontWeight: 800,
          fontSize: 38,
          color: theme.paper,
          opacity: ease(ramp(f, 20, 40)),
          lineHeight: 1.25,
        }}
      >
        20 letters ka address. Baaki 3 billion letters scan.
      </div>
    </Shell>
  );
};

const Cut: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const hit = 30;
  const drop = interpolate(f, [0, hit], [-260, 0], CL);
  const rise = interpolate(f, [0, hit], [260, 0], CL);
  const flash = Math.max(0, 1 - Math.abs(f - hit) / 8);
  const gap = ease(ramp(f, hit, hit + 18)) * 44;
  const left = "TACGATCGAT";
  const right = "CGTAGCTAAG";
  return (
    <Shell glow={theme.crimson}>
      <Eyebrow tone={theme.crimson}>mechanism · the cut</Eyebrow>

      <div style={{position: "absolute", top: 470, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
        <Seq letters={left} size={34} gap={gap} gapAt={left.length} />
        <Seq letters={right} size={34} />
      </div>
      <div style={{position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
        <Seq letters={right} size={34} gap={gap} gapAt={right.length} dim={0.75} />
        <Seq letters={left} size={34} dim={0.75} />
      </div>

      {/* blades */}
      <svg width={720} height={1280} style={{position: "absolute", inset: 0}}>
        <g transform={`translate(360 ${470 + drop})`} opacity={f > hit + 6 ? 0.25 : 1}>
          <polygon points="-150,-96 150,-96 150,-56 20,-56 0,6 -20,-56 -150,-56" fill={theme.amber} opacity={0.9} />
          <text x={0} y={-118} fill={theme.amber} fontFamily={theme.mono} fontSize={26} textAnchor="middle">
            HNH
          </text>
        </g>
        <g transform={`translate(360 ${596 + rise})`} opacity={f > hit + 6 ? 0.25 : 1}>
          <polygon points="-150,96 150,96 150,56 20,56 0,-6 -20,56 -150,56" fill={theme.crimson} opacity={0.9} />
          <text x={0} y={140} fill={theme.crimson} fontFamily={theme.mono} fontSize={26} textAnchor="middle">
            RuvC
          </text>
        </g>
        <circle cx={360} cy={532} r={70 + 90 * flash} fill={theme.paper} opacity={flash * 0.55} />
      </svg>

      <div style={{position: "absolute", top: 800, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: ease(ramp(f, 46, 66))}}>
        <Tag color={theme.crimson}>blunt cut</Tag>
        <Tag color={theme.muted}>one strand each</Tag>
      </div>
    </Shell>
  );
};

const Repair: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const a = ease(ramp(f, 8, 34));
  const b = ease(ramp(f, 40, 70));
  return (
    <Shell glow={theme.amber}>
      <Eyebrow tone={theme.amber}>consequence · the cell decides</Eyebrow>

      <div style={{position: "absolute", top: 250, left: 56, right: 56}}>
        <div style={{fontFamily: theme.mono, fontSize: 24, color: theme.crimson, letterSpacing: "0.12em"}}>PATH 1 · NHEJ</div>
        <div style={{display: "flex", alignItems: "center", gap: 0, marginTop: 20}}>
          <Seq letters="GATCCAGTA" size={30} />
          <div style={{width: 30 * (1 - a) + 6, height: 4, background: theme.crimson, opacity: 0.6}} />
          <Seq letters="TAGCTAGCA" size={30} style={{marginLeft: 30 * (1 - a)}} />
        </div>
        <div style={{marginTop: 18, fontFamily: theme.sans, fontSize: 34, fontWeight: 800, color: theme.paper, opacity: a}}>
          ends jude — ek letter gayab
        </div>
        <div style={{marginTop: 10, opacity: a}}>
          <Tag color={theme.crimson}>gene OFF</Tag>
        </div>
      </div>

      <div style={{position: "absolute", top: 650, left: 56, right: 56, opacity: b}}>
        <div style={{fontFamily: theme.mono, fontSize: 24, color: theme.teal, letterSpacing: "0.12em"}}>PATH 2 · HDR</div>
        <div style={{display: "flex", alignItems: "center", gap: 6, marginTop: 20}}>
          <Seq letters="GATCCAG" size={30} />
          <Seq letters="TA" size={30} hot={[0, 2]} />
          <Seq letters="GCTAGCA" size={30} />
        </div>
        <div style={{marginTop: 18, fontFamily: theme.sans, fontSize: 34, fontWeight: 800, color: theme.paper}}>
          template aaya — naya letter baith gaya
        </div>
        <div style={{marginTop: 10}}>
          <Tag color={theme.teal}>gene REPLACED</Tag>
        </div>
      </div>
    </Shell>
  );
};

const Nobel: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const r = 150;
  const spin = f * 0.6;
  return (
    <Shell glow={theme.gold}>
      <Eyebrow tone={theme.gold}>proof · the world agreed</Eyebrow>
      <svg width={720} height={1280} style={{position: "absolute", inset: 0}}>
        <g transform="translate(360 470)">
          {Array.from({length: 24}).map((_, i) => (
            <line
              key={i}
              x1={0}
              y1={0}
              x2={Math.cos((i / 24) * Math.PI * 2 + spin * 0.01) * 300}
              y2={Math.sin((i / 24) * Math.PI * 2 + spin * 0.01) * 300}
              stroke={theme.gold}
              strokeWidth={2}
              opacity={0.07}
            />
          ))}
          <circle r={r} fill={`${theme.gold}1f`} stroke={theme.gold} strokeWidth={5} />
          <circle r={r - 26} fill="none" stroke={theme.gold} strokeWidth={2} opacity={0.5} />
          <text y={18} textAnchor="middle" fill={theme.gold} fontFamily={theme.mono} fontSize={62} fontWeight={700}>
            2020
          </text>
          <text y={104} textAnchor="middle" fill={theme.muted} fontFamily={theme.mono} fontSize={18} letterSpacing="3">
            NOBEL · CHEMISTRY
          </text>
        </g>
      </svg>
      <div style={{position: "absolute", top: 700, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 18}}>
        {["Jennifer Doudna", "Emmanuelle Charpentier"].map((n, i) => (
          <div
            key={n}
            style={{
              fontFamily: theme.sans,
              fontWeight: 800,
              fontSize: 40,
              color: theme.paper,
              opacity: ease(ramp(f, 14 + i * 10, 32 + i * 10)),
              transform: `translateY(${(1 - ease(ramp(f, 14 + i * 10, 32 + i * 10))) * 22}px)`,
            }}
          >
            {n}
          </div>
        ))}
      </div>
      <div style={{position: "absolute", bottom: 360, left: 0, right: 0, textAlign: "center", fontFamily: theme.mono, fontSize: 24, color: theme.muted, opacity: ease(ramp(f, 40, 60))}}>
        eight years after the paper
      </div>
    </Shell>
  );
};

const Twist: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const toggle = ease(ramp(f, 34, 52));
  const on = 1 - toggle;
  return (
    <Shell glow={theme.crimson}>
      <Eyebrow tone={theme.crimson}>twist · what gets edited</Eyebrow>

      <div style={{position: "absolute", top: 250, left: 56, right: 56}}>
        <div style={{fontFamily: theme.mono, fontSize: 24, color: theme.muted, letterSpacing: "0.1em"}}>HBB — the broken gene</div>
        <div style={{display: "flex", alignItems: "center", gap: 14, marginTop: 18}}>
          <Seq letters="GAG" size={30} dim={0.6} />
          <Seq letters="GTG" size={30} hot={[0, 3]} />
          <Seq letters="CTCCTC" size={30} dim={0.6} />
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: theme.sans,
            fontWeight: 800,
            fontSize: 30,
            color: theme.crimson,
            opacity: ease(ramp(f, 10, 26)),
            textDecoration: "line-through",
            textDecorationThickness: 4,
          }}
        >
          yahan edit hoti hai? nahi.
        </div>
      </div>

      <div style={{position: "absolute", top: 560, left: 56, right: 56}}>
        <div style={{fontFamily: theme.mono, fontSize: 24, color: theme.teal, letterSpacing: "0.1em"}}>BCL11A — the switch</div>
        <div style={{display: "flex", alignItems: "center", gap: 26, marginTop: 22}}>
          <div
            style={{
              width: 150,
              height: 74,
              borderRadius: 999,
              background: `linear-gradient(90deg, ${theme.green}, ${theme.teal})`,
              opacity: 0.35 + 0.65 * on,
              border: `3px solid ${theme.teal}`,
              position: "relative",
              boxShadow: `0 0 ${30 * on}px ${theme.green}`,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 6,
                left: 6 + on * 76,
                width: 56,
                height: 56,
                borderRadius: 999,
                background: theme.paper,
              }}
            />
          </div>
          <div style={{fontFamily: theme.mono, fontSize: 30, color: on > 0.5 ? theme.green : theme.muted, letterSpacing: "0.1em"}}>
            {on > 0.5 ? "ON" : "OFF"}
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 720,
          left: 56,
          right: 56,
          padding: "26px 28px",
          borderRadius: 20,
          border: `2px solid ${theme.teal}55`,
          background: `${theme.teal}12`,
          opacity: ease(ramp(f, 52, 72)),
          transform: `translateY(${(1 - ease(ramp(f, 52, 72))) * 24}px)`,
        }}
      >
        <div style={{fontFamily: theme.sans, fontWeight: 900, fontSize: 40, color: theme.paper, lineHeight: 1.2}}>
          switch off → fetal hemoglobin on
        </div>
        <div style={{fontFamily: theme.mono, fontSize: 24, color: theme.muted, marginTop: 10}}>
          gene theek nahi hua — dobara chalu ho gaya
        </div>
      </div>
    </Shell>
  );
};

const CellShape: React.FC<{s: number; t: number; i: number}> = ({s, t, i}) => {
  const id = `crescent-${i}`;
  return (
    <svg width={s} height={s} style={{transform: `rotate(${i % 2 ? 16 : -12}deg)`}}>
      <defs>
        <mask id={id}>
          <rect x={0} y={0} width={s} height={s} fill="#ffffff" />
          <circle cx={s * 0.76} cy={s * 0.46} r={s * 0.42} fill="#000000" />
        </mask>
      </defs>
      <circle cx={s / 2} cy={s / 2} r={s / 2 - 4} fill={`${theme.crimson}2a`} stroke={`${theme.crimson}88`} strokeWidth={3} opacity={1 - t} />
      <circle cx={s / 2} cy={s / 2} r={s / 2 - 4} fill={theme.crimson} mask={`url(#${id})`} opacity={0.95 * t} />
      <circle cx={s / 2} cy={s / 2} r={s / 2 - 4} fill="none" stroke={theme.crimson} strokeWidth={3} opacity={t} />
    </svg>
  );
};

const Hbf: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const t = ease(ramp(f, 10, 52));
  const bar = 0.1 + t * 0.8;
  return (
    <Shell glow={theme.teal}>
      <Eyebrow>proof · the shape returns</Eyebrow>
      <div
        style={{
          position: "absolute",
          top: 250,
          left: 80,
          right: 80,
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          justifyContent: "center",
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <CellShape key={i} s={160} t={Math.min(1, Math.max(0, (t - i * 0.09) * 2.4))} i={i} />
        ))}
      </div>
      <div style={{position: "absolute", top: 680, left: 70, right: 70}}>
        <Bar value={bar} marker={0.3} label="fetal haemoglobin" />
      </div>
      <div
        style={{
          position: "absolute",
          top: 820,
          left: 70,
          right: 70,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: theme.mono,
          fontSize: 24,
        }}
      >
        <span style={{color: theme.crimson}}>sickle · crescent</span>
        <span style={{color: theme.teal}}>normal · round</span>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 320,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: ease(ramp(f, dur * 0.5, dur * 0.7)),
        }}
      >
        <Tag color={theme.teal}>same blood, different protein</Tag>
      </div>
    </Shell>
  );
};

const Proof: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [12, dur - 20], [0, 29], CL));
  return (
    <Shell glow={theme.green}>
      <Eyebrow tone={theme.green}>proof · the number</Eyebrow>
      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: theme.sans,
          fontWeight: 900,
          fontSize: 150,
          letterSpacing: "-0.04em",
          color: theme.paper,
        }}
      >
        {n}
        <span style={{fontSize: 74, color: theme.muted}}>/30</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div style={{display: "grid", gridTemplateColumns: "repeat(10, 46px)", gap: 12}}>
        {Array.from({length: 30}).map((_, i) => {
          const on = i < 29 && f > 12 + (i * (dur - 32)) / 29;
          return (
            <div
              key={i}
              style={{
                width: 46,
                height: 46,
                borderRadius: 999,
                background: on ? theme.green : "rgba(255,255,255,.10)",
                boxShadow: on ? `0 0 22px ${theme.green}77` : "none",
                transform: `scale(${on ? 1 : 0.86})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: theme.ink,
                fontFamily: theme.mono,
                fontSize: 26,
                fontWeight: 700,
              }}
            >
              {on ? "✓" : ""}
            </div>
          );
        })}
        </div>
      </div>
      <div style={{position: "absolute", top: 700, left: 60, right: 60, textAlign: "center", fontFamily: theme.sans, fontSize: 34, fontWeight: 800, color: theme.paper, opacity: ease(ramp(f, dur * 0.5, dur * 0.7)), lineHeight: 1.3}}>
        ek saal. ek bhi pain crisis nahi.
      </div>
      <div style={{position: "absolute", bottom: 400, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, opacity: ease(ramp(f, dur * 0.62, dur * 0.8))}}>
        <Tag color={theme.green}>93.5%</Tag>
        <Tag color={theme.muted}>no severe crises</Tag>
      </div>
    </Shell>
  );
};

const Cost: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const price = interpolate(f, [4, 46], [0, 2.2], CL);
  const chips = ["chemo conditioning", "weeks in hospital", "fertility risk"];
  return (
    <Shell glow={theme.amber}>
      <Eyebrow tone={theme.amber}>escalation · the price</Eyebrow>
      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: theme.sans,
          fontWeight: 900,
          fontSize: 156,
          color: theme.amber,
          letterSpacing: "-0.05em",
          textShadow: `0 0 60px ${theme.amber}55`,
        }}
      >
        ${price.toFixed(1)}M
      </div>
      <div style={{position: "absolute", top: 430, left: 0, right: 0, textAlign: "center", fontFamily: theme.mono, fontSize: 26, color: theme.muted, letterSpacing: "0.1em"}}>
        per patient · one-time infusion
      </div>
      <div style={{position: "absolute", top: 560, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 16}}>
        {chips.map((c, i) => (
          <div
            key={c}
            style={{
              padding: "20px 26px",
              borderRadius: 16,
              border: `2px solid ${theme.crimson}66`,
              background: `${theme.crimson}14`,
              fontFamily: theme.sans,
              fontSize: 34,
              fontWeight: 800,
              color: theme.paper,
              opacity: ease(ramp(f, 30 + i * 10, 48 + i * 10)),
              transform: `translateX(${(1 - ease(ramp(f, 30 + i * 10, 48 + i * 10))) * -40}px)`,
            }}
          >
            + {c}
          </div>
        ))}
      </div>
      <div style={{position: "absolute", bottom: 330, left: 60, right: 60, textAlign: "center", fontFamily: theme.sans, fontSize: 32, fontWeight: 800, color: theme.muted, opacity: ease(ramp(f, dur * 0.62, dur * 0.8))}}>
        100,000+ patients in the US alone
      </div>
    </Shell>
  );
};

const Base: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const off = ease(ramp(f, 18, 36));
  const flip = ease(ramp(f, 42, 58));
  return (
    <Shell glow={theme.blue}>
      <Eyebrow tone={theme.blue}>next generation · base editor</Eyebrow>

      <svg width={720} height={1280} style={{position: "absolute", inset: 0}}>
        <g transform="translate(360 520)">
          <ellipse rx={210} ry={150} fill={`${theme.blue}1f`} stroke={`${theme.blue}77`} strokeWidth={3} />
          <polygon points="-150,-190 150,-190 150,-150 20,-150 0,-96 -20,-150 -150,-150" fill={theme.amber} opacity={1 - off * 0.75} />
          <polygon points="-150,190 150,190 150,150 20,150 0,96 -20,150 -150,150" fill={theme.crimson} opacity={1 - off * 0.75} />
          <text x={0} y={-212} textAnchor="middle" fill={theme.amber} fontFamily={theme.mono} fontSize={22} opacity={1 - off * 0.6}>
            blade 1
          </text>
          <text x={0} y={232} textAnchor="middle" fill={theme.crimson} fontFamily={theme.mono} fontSize={22} opacity={1 - off * 0.6}>
            blade 2 · off
          </text>
          <rect x={-190} y={-14} width={380} height={28} rx={14} fill={theme.muted} opacity={0.25} />
        </g>
      </svg>

      <div style={{position: "absolute", top: 215, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 10, alignItems: "center"}}>
        <Seq letters="GAT" size={34} dim={0.55} />
        <div style={{position: "relative", width: 46, height: 54, display: "flex", alignItems: "center", justifyContent: "center"}}>
          <div style={{position: "absolute", fontFamily: theme.mono, fontSize: 40, fontWeight: 700, color: theme.blue, opacity: 1 - flip}}>C</div>
          <div style={{position: "absolute", fontFamily: theme.mono, fontSize: 40, fontWeight: 700, color: theme.amber, opacity: flip, textShadow: `0 0 24px ${theme.amber}`}}>T</div>
        </div>
        <Seq letters="AGCT" size={34} dim={0.55} />
      </div>

      <div style={{position: "absolute", top: 760, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 14}}>
        <Tag color={theme.blue}>one strand nicked</Tag>
        <Tag color={theme.amber}>deaminase · C → T, A → G</Tag>
        <div style={{fontFamily: theme.sans, fontSize: 30, fontWeight: 800, color: theme.paper, opacity: ease(ramp(f, dur * 0.55, dur * 0.75)), lineHeight: 1.3}}>
          ek letter badla — poori line nahi todi
        </div>
      </div>
    </Shell>
  );
};

const Beam: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const bar = 0.2 + ease(ramp(f, 10, 60)) * 0.55;
  const gone = ease(ramp(f, 40, 76));
  return (
    <Shell glow={theme.teal}>
      <Eyebrow>proof · base editing in patients</Eyebrow>
      <div style={{position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", fontFamily: theme.sans, fontWeight: 900, fontSize: 58, color: theme.paper, letterSpacing: "-0.02em"}}>
        BEAM-101 · n = 17
      </div>
      <div style={{position: "absolute", top: 380, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
        <div style={{display: "grid", gridTemplateColumns: "repeat(9, 48px)", gap: 14}}>
        {Array.from({length: 17}).map((_, i) => (
          <div
            key={i}
            style={{
              width: 48,
              height: 48,
              borderRadius: 999,
              border: `2px solid ${theme.teal}99`,
              background: `${theme.teal}${Math.round((0.15 + 0.5 * gone) * 255).toString(16).padStart(2, "0")}`,
              opacity: 1 - gone * 0.55,
              transform: `scale(${1 - gone * 0.25})`,
            }}
          />
        ))}
        </div>
      </div>
      <div style={{position: "absolute", top: 640, left: 70, right: 70}}>
        <Bar value={bar} marker={0.6} label="fetal haemoglobin after edit" />
      </div>
      <div style={{position: "absolute", top: 760, left: 70, right: 70, fontFamily: theme.sans, fontSize: 36, fontWeight: 800, color: theme.paper, opacity: ease(ramp(f, dur * 0.45, dur * 0.65)), lineHeight: 1.28}}>
        sickle haemoglobin lagbhag zero.
      </div>
      <div style={{position: "absolute", bottom: 320, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: ease(ramp(f, dur * 0.65, dur * 0.82))}}>
        <Tag color={theme.teal}>no double-strand break</Tag>
      </div>
    </Shell>
  );
};

const Prime: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const found = ease(ramp(f, 8, 24));
  const typed = Math.floor(interpolate(f, [30, dur - 18], [0, 6], CL));
  const target = "GCTAGC";
  const caret = Math.floor(f / 8) % 2 === 0;
  return (
    <Shell glow={theme.blue}>
      <Eyebrow tone={theme.blue}>next generation · prime editing</Eyebrow>

      <div style={{position: "absolute", top: 300, left: 50, right: 50}}>
        <div style={{fontFamily: theme.mono, fontSize: 22, color: theme.muted, letterSpacing: "0.14em"}}>FIND</div>
        <div style={{display: "flex", marginTop: 14, position: "relative"}}>
          <Seq letters="ATCGGATC" size={32} dim={0.5} />
          <div style={{position: "relative"}}>
            <Seq letters="CAGTA" size={32} hot={[0, 5]} />
            <div style={{position: "absolute", inset: -6, border: `3px solid ${theme.blue}`, borderRadius: 8, opacity: found, boxShadow: `0 0 26px ${theme.blue}66`}} />
          </div>
          <Seq letters="GCTAGCAT" size={32} dim={0.5} />
        </div>
      </div>

      <div style={{position: "absolute", top: 470, left: 50, right: 50}}>
        <div style={{fontFamily: theme.mono, fontSize: 22, color: theme.muted, letterSpacing: "0.14em"}}>REPLACE</div>
        <div style={{display: "flex", marginTop: 14, alignItems: "center"}}>
          <Seq letters="ATCGGATC" size={32} dim={0.5} />
          <Seq letters={target.slice(0, typed)} size={32} hot={[0, typed]} />
          <div style={{width: 3, height: 38, background: theme.teal, opacity: caret ? 1 : 0.15, marginLeft: 2}} />
          <Seq letters="GCTAGCAT" size={32} dim={0.5} style={{marginLeft: 4}} />
        </div>
      </div>

      <div style={{position: "absolute", top: 620, left: 50, right: 50, display: "flex", flexDirection: "column", gap: 14}}>
        <Tag color={theme.teal}>reverse transcriptase likhta hai</Tag>
        <div style={{fontFamily: theme.sans, fontSize: 32, fontWeight: 800, color: theme.paper, opacity: ease(ramp(f, 40, 60)), lineHeight: 1.3}}>
          koi bhi letter, chhota insert, chhota delete — bina double-strand break
        </div>
      </div>
    </Shell>
  );
};

const Baby: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const sweep = ease(ramp(f, 6, dur - 26));
  const months = ["0", "1", "2", "3", "4", "5", "6"];
  return (
    <Shell glow={theme.green}>
      <Eyebrow tone={theme.green}>may 2025 · n = 1</Eyebrow>

      <div style={{position: "absolute", top: 300, left: 60, right: 60}}>
        <div style={{display: "flex", justifyContent: "space-between", fontFamily: theme.mono, fontSize: 24, color: theme.muted}}>
          {months.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div style={{position: "relative", height: 6, background: "rgba(255,255,255,.12)", marginTop: 10, borderRadius: 3}}>
          <div style={{position: "absolute", left: 0, top: 0, bottom: 0, width: `${sweep * 100}%`, background: theme.green, borderRadius: 3, boxShadow: `0 0 20px ${theme.green}`}} />
          <div style={{position: "absolute", left: `${sweep * 100}%`, top: -9, width: 24, height: 24, borderRadius: 999, background: theme.paper, transform: "translateX(-12px)"}} />
        </div>
        <div style={{fontFamily: theme.mono, fontSize: 22, color: theme.muted, marginTop: 12, letterSpacing: "0.1em"}}>
          diagnosis → custom editor → infusion
        </div>
      </div>

      <svg width={720} height={1280} style={{position: "absolute", inset: 0}}>
        <g transform="translate(360 760)">
          <path d="M -130 40 C -130 -40 -40 -70 30 -60 C 120 -48 150 20 120 70 C 80 130 -60 130 -110 96 C -130 82 -130 60 -130 40 Z" fill={`${theme.amber}22`} stroke={theme.amber} strokeWidth={3} />
          <text x={0} y={18} textAnchor="middle" fill={theme.amber} fontFamily={theme.mono} fontSize={22} opacity={0.9}>
            liver
          </text>
          {Array.from({length: 14}).map((_, i) => {
            const t = Math.min(1, Math.max(0, (sweep * 1.35 - i * 0.06)));
            return (
              <circle
                key={i}
                cx={-300 + t * 300}
                cy={-120 + (i % 5) * 34}
                r={9}
                fill={theme.green}
                opacity={0.25 + 0.7 * t}
              />
            );
          })}
        </g>
      </svg>

      <div style={{position: "absolute", top: 980, left: 60, right: 60, textAlign: "center", fontFamily: theme.sans, fontSize: 32, fontWeight: 800, color: theme.paper, opacity: ease(ramp(f, dur * 0.5, dur * 0.7)), lineHeight: 1.3}}>
        ek bachche ke liye, chhe mahine mein — lipid nanoparticle se seedha liver tak
      </div>
    </Shell>
  );
};

const Trials: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  return (
    <Shell glow={theme.teal}>
      <Eyebrow>june 2025 · the field</Eyebrow>
      <div style={{position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", fontFamily: theme.sans, fontWeight: 900, fontSize: 150, color: theme.paper, letterSpacing: "-0.04em"}}>
        {Math.round(interpolate(f, [4, dur - 26], [0, 20], CL))}
      </div>
      <div style={{position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", fontFamily: theme.mono, fontSize: 26, color: theme.muted, letterSpacing: "0.14em"}}>
        BASE + PRIME EDITING TRIALS
      </div>
      <div style={{position: "absolute", top: 520, left: 0, right: 0, display: "flex", justifyContent: "center"}}>
        <div style={{display: "grid", gridTemplateColumns: "repeat(5, 68px)", gap: 16}}>
        {Array.from({length: 20}).map((_, i) => {
          const on = f > 4 + (i * (dur - 26)) / 20;
          return (
            <div
              key={i}
              style={{
                width: 68,
                height: 44,
                borderRadius: 8,
                border: `2px solid ${on ? theme.teal : "rgba(255,255,255,.15)"}`,
                background: on ? `${theme.teal}26` : "transparent",
                opacity: on ? 1 : 0.25,
                transform: `translateY(${on ? 0 : 10}px)`,
              }}
            />
          );
        })}
        </div>
      </div>
      <div style={{position: "absolute", top: 830, left: 60, right: 60, textAlign: "center", fontFamily: theme.sans, fontSize: 34, fontWeight: 800, color: theme.paper, opacity: ease(ramp(f, dur * 0.5, dur * 0.7)), lineHeight: 1.3}}>
        ek bimari. ek mareez. ek design.
      </div>
    </Shell>
  );
};

const Close: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const tools = [
    {icon: "✂", label: "scissors", sub: "knock out", tone: theme.crimson},
    {icon: "✎", label: "pencil", sub: "one letter", tone: theme.amber},
    {icon: "⌨", label: "writer", sub: "new sequence", tone: theme.teal},
  ];
  return (
    <Shell glow={theme.amber}>
      <div style={{position: "absolute", top: 200, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 18}}>
        {tools.map((t, i) => (
          <div
            key={t.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 26,
              padding: "20px 26px",
              borderRadius: 18,
              border: `2px solid ${t.tone}55`,
              background: `${t.tone}12`,
              opacity: ease(ramp(f, 4 + i * 8, 20 + i * 8)),
              transform: `translateX(${(1 - ease(ramp(f, 4 + i * 8, 20 + i * 8))) * 40}px)`,
            }}
          >
            <div style={{fontSize: 48, color: t.tone, width: 60, textAlign: "center"}}>{t.icon}</div>
            <div>
              <div style={{fontFamily: theme.sans, fontWeight: 900, fontSize: 38, color: theme.paper}}>{t.label}</div>
              <div style={{fontFamily: theme.mono, fontSize: 24, color: theme.muted}}>{t.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          top: 640,
          left: 60,
          right: 60,
          textAlign: "center",
          fontFamily: theme.sans,
          fontWeight: 900,
          fontSize: 52,
          color: theme.paper,
          lineHeight: 1.22,
          letterSpacing: "-0.02em",
          opacity: ease(ramp(f, dur * 0.42, dur * 0.62)),
          transform: `translateY(${(1 - ease(ramp(f, dur * 0.42, dur * 0.62))) * 26}px)`,
        }}
      >
        CRISPR ab likhne ka
        <br />
        tool hai.
      </div>

      <div
        style={{
          position: "absolute",
          top: 860,
          left: 60,
          right: 60,
          textAlign: "center",
          fontFamily: theme.mono,
          fontSize: 30,
          color: theme.amber,
          letterSpacing: "0.04em",
          opacity: ease(ramp(f, dur * 0.62, dur * 0.8)),
        }}
      >
        asli sawaal: $2.2M — kaun dega?
      </div>
    </Shell>
  );
};

/* ------------------------------------------------------------------ export */

export const SCENES: Record<string, React.FC<{dur: number}>> = {
  "01-hook": Hook,
  "02-setup": Setup,
  "03-guide": Guide,
  "04-cut": Cut,
  "05-repair": Repair,
  "06-nobel": Nobel,
  "07-twist": Twist,
  "08-hbf": Hbf,
  "09-proof": Proof,
  "10-cost": Cost,
  "11-base": Base,
  "12-beam": Beam,
  "13-prime": Prime,
  "14-baby": Baby,
  "15-trials": Trials,
  "16-close": Close,
};
