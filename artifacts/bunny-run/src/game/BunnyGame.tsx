import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";

type GameState = "loading" | "menu" | "playing" | "gameover" | "webgl_error";
type Difficulty = "easy" | "normal" | "hard";

interface GameStats {
  score: number;
  coins: number;
  highScore: number;
}

interface DifficultyConfig {
  startSpeed: number;
  maxExtraSpeed: number;
  rampFrames: number;
  obstacleMin: number;
  obstacleStart: number;
  coinMin: number;
  coinStart: number;
}

const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy:   { startSpeed: 0.12, maxExtraSpeed: 0.12, rampFrames: 6000, obstacleStart: 1.5, obstacleMin: 1.0, coinStart: 1.4, coinMin: 1.0 },
  normal: { startSpeed: 0.18, maxExtraSpeed: 0.20, rampFrames: 4000, obstacleStart: 1.2, obstacleMin: 0.75, coinStart: 1.1, coinMin: 0.75 },
  hard:   { startSpeed: 0.26, maxExtraSpeed: 0.26, rampFrames: 2500, obstacleStart: 0.95, obstacleMin: 0.52, coinStart: 0.9, coinMin: 0.6 },
};

export default function BunnyGame() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ReturnType<typeof createEngine> | null>(null);
  const [gameState, setGameState] = useState<GameState>("loading");
  const [stats, setStats] = useState<GameStats>({ score: 0, coins: 0, highScore: 0 });
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

  const onStats = useCallback((score: number, coins: number) => {
    setStats(prev => ({ score, coins, highScore: Math.max(prev.highScore, score) }));
  }, []);

  const onGameOver = useCallback(() => setGameState("gameover"), []);
  const onWebGLError = useCallback(() => setGameState("webgl_error"), []);

  // Loading → menu
  useEffect(() => {
    const t = setTimeout(() => setGameState("menu"), 1800);
    return () => clearTimeout(t);
  }, []);

  // Init engine
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = createEngine(mountRef.current, onStats, onGameOver, onWebGLError);
    engineRef.current = engine;
    return () => engine.destroy();
  }, [onStats, onGameOver, onWebGLError]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameState !== "playing") return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") engineRef.current?.moveLeft();
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") engineRef.current?.moveRight();
      if (e.key === "ArrowUp" || e.key === " " || e.key === "w" || e.key === "W") {
        e.preventDefault();
        engineRef.current?.jump();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gameState]);

  // Sync running state
  useEffect(() => {
    if (gameState === "playing") engineRef.current?.resume();
    else engineRef.current?.pause();
  }, [gameState]);

  const handleStart = () => {
    engineRef.current?.reset(DIFFICULTY_CONFIGS[difficulty]);
    setStats(s => ({ ...s, score: 0, coins: 0 }));
    setGameState("playing");
    setTimeout(() => engineRef.current?.resume(), 10);
  };

  return (
    <div style={{ width: "100%", height: "100vh", overflow: "hidden", position: "relative", fontFamily: "'Segoe UI', Helvetica, Arial, sans-serif" }}>
      {/* THREE.JS MOUNT */}
      <div ref={mountRef} style={{ width: "100%", height: "100%" }} />

      {/* LOADING */}
      {gameState === "loading" && (
        <div style={overlay("linear-gradient(160deg,#ffb6d9,#ffd6ea,#fff0f8)")}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 80, animation: "bunnyBounce 0.7s ease-in-out infinite alternate" }}>🐰</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#b5387a", marginTop: 16 }}>Bunny Run</div>
            <div style={{ marginTop: 12, color: "#d47aaa", fontSize: 15 }}>Loading 3D kawaii world…</div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 20 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff69b4", animation: `dotPulse 0.9s ${i * 0.18}s ease-in-out infinite alternate` }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MENU */}
      {gameState === "menu" && (
        <div style={overlay("radial-gradient(ellipse at 50% 40%,#ffb6d9 0%,#ffd6ea 45%,#fff0f8 100%)")}>
          <div style={{ textAlign: "center", padding: "0 24px", minWidth: 300 }}>
            <div style={{ fontSize: 88, animation: "bunnyBounce 1.2s ease-in-out infinite alternate" }}>🐰</div>
            <h1 style={{ fontSize: 48, fontWeight: 900, color: "#b5387a", margin: "12px 0 4px", textShadow: "0 3px 12px rgba(181,56,122,0.25)" }}>Bunny Run</h1>
            <p style={{ color: "#d47aaa", fontSize: 15, margin: "0 0 20px" }}>3D endless runner · collect coins · dodge obstacles!</p>

            {/* Difficulty selector */}
            <div style={{ marginBottom: 22 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#c8799e", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>Difficulty</div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                {(["easy", "normal", "hard"] as Difficulty[]).map(d => {
                  const meta = { easy: { label: "🌸 Easy", desc: "Relaxed pace" }, normal: { label: "⭐ Normal", desc: "Balanced fun" }, hard: { label: "🔥 Hard", desc: "Full speed" } }[d];
                  const active = difficulty === d;
                  return (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      style={{
                        flex: 1, padding: "10px 6px", border: "none", borderRadius: 16, cursor: "pointer",
                        background: active ? "linear-gradient(135deg,#ff69b4,#b5387a)" : "rgba(255,255,255,0.75)",
                        color: active ? "white" : "#b5387a",
                        fontWeight: 800, fontSize: 13,
                        boxShadow: active ? "0 4px 16px rgba(181,56,122,0.35)" : "0 2px 8px rgba(181,56,122,0.10)",
                        transform: active ? "scale(1.06)" : "scale(1)",
                        transition: "all 0.18s ease",
                        outline: active ? "2.5px solid rgba(255,255,255,0.6)" : "none",
                      }}
                    >
                      <div>{meta.label}</div>
                      <div style={{ fontSize: 10, opacity: 0.8, marginTop: 2, fontWeight: 600 }}>{meta.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {stats.highScore > 0 && (
              <div style={{ background: "rgba(255,105,180,0.13)", border: "1.5px solid rgba(255,105,180,0.25)", borderRadius: 14, padding: "7px 22px", marginBottom: 18, display: "inline-block", color: "#b5387a", fontSize: 14, fontWeight: 700 }}>
                🏆 Best: {stats.highScore}
              </div>
            )}
            <button onClick={handleStart} style={primaryBtn}>▶ Play</button>
            <div style={{ marginTop: 22, color: "#c8799e", fontSize: 13, lineHeight: 2.1 }}>
              <div>⬅ ➡ / A D — switch lanes</div>
              <div>⬆ Space / W — jump</div>
              <div>📱 Tap buttons below on mobile</div>
            </div>
          </div>
        </div>
      )}

      {/* HUD */}
      {gameState === "playing" && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", padding: "14px 20px", pointerEvents: "none", zIndex: 10 }}>
          <HudPill>⭐ {stats.score}</HudPill>
          <HudPill>🪙 {stats.coins}</HudPill>
          <HudPill>🏆 {stats.highScore}</HudPill>
        </div>
      )}

      {/* GAME OVER */}
      {gameState === "gameover" && (
        <div style={overlay("rgba(25,0,18,0.7)", "blur(6px)")}>
          <div style={{ background: "rgba(255,243,252,0.98)", borderRadius: 28, padding: "44px 52px", textAlign: "center", maxWidth: 360, boxShadow: "0 24px 72px rgba(0,0,0,0.38)" }}>
            <div style={{ fontSize: 60 }}>💔</div>
            <h2 style={{ fontSize: 36, fontWeight: 900, color: "#b5387a", margin: "10px 0 22px" }}>Game Over</h2>
            <div style={{ display: "flex", justifyContent: "center" }}>
              {[["⭐", stats.score, "SCORE"], ["🪙", stats.coins, "COINS"], ["🏆", stats.highScore, "BEST"]].map(([icon, val, label], i, arr) => (
                <div key={label as string} style={{ flex: 1, textAlign: "center", padding: "0 12px", borderRight: i < arr.length - 1 ? "1px solid #f5d0e6" : "none" }}>
                  <div style={{ fontSize: 22 }}>{icon as string}</div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: "#ff69b4", lineHeight: 1.2 }}>{val as number}</div>
                  <div style={{ fontSize: 11, color: "#d47aaa", letterSpacing: 0.8, marginTop: 2 }}>{label as string}</div>
                </div>
              ))}
            </div>
            <button onClick={handleStart} style={{ ...primaryBtn, marginTop: 28 }}>🔄 Play Again</button>
            <button onClick={() => setGameState("menu")} style={ghostBtn}>Menu</button>
          </div>
        </div>
      )}

      {/* WEBGL NOT AVAILABLE */}
      {gameState === "webgl_error" && (
        <div style={overlay("radial-gradient(ellipse at 50% 40%,#ffb6d9,#fff0f8)")}>
          <div style={{ textAlign: "center", maxWidth: 420, padding: "0 28px" }}>
            <div style={{ fontSize: 64 }}>🐰</div>
            <h2 style={{ fontSize: 28, fontWeight: 900, color: "#b5387a", margin: "16px 0 12px" }}>3D Needs a Real Browser Tab</h2>
            <p style={{ color: "#c8799e", fontSize: 15, lineHeight: 1.7, marginBottom: 24 }}>
              This preview runs in a sandboxed iframe that blocks WebGL.<br />
              Open the app in a new browser tab to play the full 3D experience!
            </p>
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...primaryBtn, display: "inline-block", textDecoration: "none", padding: "14px 32px", width: "auto" }}
            >
              ↗ Open in New Tab
            </a>
            <p style={{ marginTop: 20, color: "#d4a0bb", fontSize: 13 }}>Or deploy the app — WebGL works on the live URL.</p>
          </div>
        </div>
      )}

      {/* MOBILE CONTROLS */}
      {gameState === "playing" && (
        <div style={{ position: "absolute", bottom: 24, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18, zIndex: 20 }}>
          <button style={ctrlBtn} onPointerDown={e => { e.preventDefault(); engineRef.current?.moveLeft(); }}>◀</button>
          <button style={ctrlBtn} onPointerDown={e => { e.preventDefault(); engineRef.current?.jump(); }}>▲</button>
          <button style={ctrlBtn} onPointerDown={e => { e.preventDefault(); engineRef.current?.moveRight(); }}>▶</button>
        </div>
      )}

      <style>{`
        @keyframes bunnyBounce { from { transform: translateY(0) rotate(-3deg); } to { transform: translateY(-14px) rotate(3deg); } }
        @keyframes dotPulse { from { opacity: 0.25; transform: scale(0.7); } to { opacity: 1; transform: scale(1.3); } }
      `}</style>
    </div>
  );
}

function HudPill({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.82)", backdropFilter: "blur(8px)", borderRadius: 22, padding: "6px 16px", fontSize: 16, fontWeight: 700, color: "#b5387a", boxShadow: "0 2px 10px rgba(181,56,122,0.14)" }}>
      {children}
    </div>
  );
}

function overlay(bg: string, backdropFilter?: string): React.CSSProperties {
  return { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: bg, zIndex: 100, backdropFilter };
}

const primaryBtn: React.CSSProperties = {
  display: "block", width: "100%", padding: "15px 0",
  background: "linear-gradient(135deg,#ff69b4 0%,#b5387a 100%)",
  color: "white", border: "none", borderRadius: 22, fontSize: 19, fontWeight: 800,
  cursor: "pointer", boxShadow: "0 6px 22px rgba(181,56,122,0.38)", letterSpacing: 0.5,
};
const ghostBtn: React.CSSProperties = {
  display: "block", width: "100%", padding: "13px 0",
  background: "transparent", color: "#b5387a", border: "2px solid #f5d0e6", borderRadius: 22,
  fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 12,
};
const ctrlBtn: React.CSSProperties = {
  width: 74, height: 74, borderRadius: "50%",
  background: "rgba(255,105,180,0.82)", backdropFilter: "blur(8px)",
  color: "white", border: "none", fontSize: 24, fontWeight: 700,
  cursor: "pointer", boxShadow: "0 4px 18px rgba(0,0,0,0.22)",
  touchAction: "manipulation", userSelect: "none", WebkitUserSelect: "none",
};

/* =====================================================================
   THREE.JS 3D ENGINE
   ===================================================================== */

function createEngine(
  container: HTMLElement,
  onStats: (score: number, coins: number) => void,
  onGameOver: () => void,
  onWebGLError: () => void
) {
  let running = false;
  let animId = 0;
  let score = 0;
  let coinCount = 0;
  let lane = 1;
  let targetLaneX = 0;
  let isJumping = false;
  let jumpVY = 0;
  let frame = 0;
  let speed = 0.18;
  let cfg: DifficultyConfig = DIFFICULTY_CONFIGS.normal;

  const LANES = [-2.2, 0, 2.2];
  const obstacles: THREE.Group[] = [];
  const coins: THREE.Mesh[] = [];
  const particles: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number }[] = [];

  // ---- Scene ----
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffd6ea);
  scene.fog = new THREE.Fog(0xffd6ea, 22, 65);

  // ---- Camera ----
  const camera = new THREE.PerspectiveCamera(62, container.clientWidth / container.clientHeight, 0.1, 200);
  camera.position.set(0, 4.2, 8.5);
  camera.lookAt(0, 0.5, -2);

  // ---- Renderer ----
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  } catch {
    onWebGLError();
    return makeDummyEngine();
  }

  // Check context creation actually succeeded
  const ctx = renderer.getContext();
  if (!ctx) {
    renderer.dispose();
    onWebGLError();
    return makeDummyEngine();
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  // ---- Lights ----
  scene.add(new THREE.AmbientLight(0xffe0f0, 0.8));

  const sun = new THREE.DirectionalLight(0xfff5e8, 1.3);
  sun.position.set(4, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 80;
  scene.add(sun);

  const fill = new THREE.PointLight(0xff99cc, 0.5, 25);
  fill.position.set(-5, 3, 5);
  scene.add(fill);

  // ---- Floor / track ----
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf8b4d4, roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 250), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -100;
  floor.receiveShadow = true;
  scene.add(floor);

  // Side grass
  for (const side of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(30, 250), new THREE.MeshStandardMaterial({ color: 0xffc8e4, roughness: 1 }));
    g.rotation.x = -Math.PI / 2;
    g.position.set(side * 18, -0.01, -100);
    scene.add(g);
  }

  // Lane dividers (dashes)
  for (let z = -2; z > -120; z -= 4) {
    for (const x of [-1.1, 1.1]) {
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.01, 1.6),
        new THREE.MeshStandardMaterial({ color: 0xffaacc })
      );
      dash.position.set(x, 0.005, z);
      scene.add(dash);
    }
  }

  // ---- Clouds ----
  function makeCloud(x: number, y: number, z: number) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
    for (const [cx, cy, cz, r] of [[0, 0, 0, 1.1], [-1.0, -0.2, 0, 0.8], [1.0, -0.15, 0, 0.85], [0, 0.45, 0, 0.7], [-0.5, 0.3, 0.3, 0.55]]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r as number, 8, 8), mat);
      s.position.set(cx as number, cy as number, cz as number);
      g.add(s);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(0.5 + Math.random() * 0.5);
    scene.add(g);
    return g;
  }

  const clouds: THREE.Group[] = [];
  for (let z = -5; z > -70; z -= 9) {
    const side = Math.random() < 0.5 ? -1 : 1;
    clouds.push(makeCloud(side * (8 + Math.random() * 5), 5 + Math.random() * 3, z));
  }

  // ---- Trees ----
  function makeTree(x: number, z: number) {
    const g = new THREE.Group();
    const h = 1.2 + Math.random() * 1.8;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, h, 6), new THREE.MeshStandardMaterial({ color: 0xd4956a }));
    trunk.position.y = h / 2;
    trunk.castShadow = true;
    g.add(trunk);
    const topColors = [0xff99cc, 0xffcc99, 0x99ddff, 0xccff99, 0xff99ff];
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.3, 8, 8), new THREE.MeshStandardMaterial({ color: topColors[Math.floor(Math.random() * topColors.length)] }));
    top.position.y = h + 0.35;
    top.castShadow = true;
    g.add(top);
    g.position.set(x, 0, z);
    scene.add(g);
  }
  for (let z = -5; z > -90; z -= 5) {
    if (Math.random() < 0.7) makeTree((Math.random() < 0.5 ? -1 : 1) * (4.5 + Math.random() * 3.5), z);
  }

  // ---- Bunny (player) ----
  function makeBunny() {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xfff0f5, roughness: 0.5 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xffb6c8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x221122 });
    const blush = new THREE.MeshStandardMaterial({ color: 0xff99bb, transparent: true, opacity: 0.55 });

    // Body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), white);
    body.castShadow = true;
    g.add(body);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), white);
    head.position.set(0.08, 0.65, 0.1);
    head.castShadow = true;
    g.add(head);

    // Ears
    for (const [ex, rot] of [[-0.14, 0.18], [0.14, -0.18]] as [number, number][]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.58, 8), white);
      ear.position.set(ex, 1.1, 0.1);
      ear.rotation.z = rot;
      ear.castShadow = true;
      g.add(ear);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.48, 8), pink);
      inner.position.copy(ear.position);
      inner.rotation.copy(ear.rotation);
      inner.position.z += 0.045;
      g.add(inner);
    }

    // Eyes
    for (const ex of [-0.12, 0.2]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), dark);
      eye.position.set(0.08 + ex, 0.7, 0.42);
      g.add(eye);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      shine.position.set(0.08 + ex + 0.02, 0.72, 0.47);
      g.add(shine);
    }

    // Nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff88bb }));
    nose.position.set(0.08, 0.63, 0.47);
    g.add(nose);

    // Blush
    for (const bx of [-0.1, 0.26]) {
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), blush);
      b.position.set(0.08 + bx, 0.62, 0.455);
      g.add(b);
    }

    // Tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), white);
    tail.position.set(0, 0.1, -0.44);
    g.add(tail);

    return g;
  }

  const bunny = makeBunny();
  bunny.position.set(0, 0.55, 0);
  scene.add(bunny);
  targetLaneX = LANES[1];

  // ---- Obstacle factory ----
  function makeObstacle(laneIndex: number): THREE.Group {
    const g = new THREE.Group();
    const type = Math.floor(Math.random() * 3);
    const colors = [0xff4466, 0xff5533, 0xcc2255];
    const mat = new THREE.MeshStandardMaterial({ color: colors[type] });

    if (type === 0) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.7), mat);
      m.position.y = 0.425;
      m.castShadow = true;
      g.add(m);
      // face
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
      for (const ex of [-0.16, 0.16]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eyeMat);
        e.position.set(ex, 0.55, 0.36);
        g.add(e);
      }
    } else if (type === 1) {
      // cone spike
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.0, 8), mat);
      m.position.y = 0.5;
      m.castShadow = true;
      g.add(m);
    } else {
      // dodecahedron rock
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mat);
      m.position.y = 0.5;
      m.castShadow = true;
      g.add(m);
    }

    g.position.set(LANES[laneIndex], 0, -32);
    scene.add(g);
    return g;
  }

  // ---- Coin factory ----
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffdd00, metalness: 0.8, roughness: 0.2 });
  function makeCoin(laneIndex: number, z: number): THREE.Mesh {
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 20), coinMat);
    c.position.set(LANES[laneIndex], 0.9, z);
    c.rotation.x = Math.PI / 2;
    scene.add(c);
    return c;
  }

  // ---- Particle ----
  const particleMat = new THREE.MeshStandardMaterial({ color: 0xffdd00 });
  function emitParticles(pos: THREE.Vector3) {
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), particleMat.clone());
      p.position.copy(pos);
      scene.add(p);
      const angle = (Math.PI * 2 * i) / 7;
      particles.push({ mesh: p, vx: Math.cos(angle) * 0.08, vy: 0.12 + Math.random() * 0.08, vz: Math.sin(angle) * 0.05, life: 1 });
    }
  }

  // ---- Spawn timers ----
  let obstacleTimer = 0;
  let coinTimer = 0;

  // ---- Resize ----
  const onResize = () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  window.addEventListener("resize", onResize);

  const clock = new THREE.Clock();

  // ---- Game loop ----
  function loop() {
    animId = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    // Bunny idle + lane lerp
    bunny.position.x += (targetLaneX - bunny.position.x) * Math.min(0.18 * (dt / 0.016), 1);

    // Jump
    if (isJumping) {
      bunny.position.y += jumpVY;
      jumpVY -= 0.022;
      if (bunny.position.y <= 0.55) {
        bunny.position.y = 0.55;
        isJumping = false;
        jumpVY = 0;
      }
    } else {
      bunny.position.y = 0.55 + Math.sin(elapsed * 5) * 0.04;
    }
    bunny.rotation.y = Math.sin(elapsed * 3) * 0.05;

    if (running) {
      frame++;
      speed = cfg.startSpeed + Math.min(frame / cfg.rampFrames, cfg.maxExtraSpeed);

      // Move obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.position.z += speed;
        o.children[0]?.rotateY(0.03);
        // Collision
        if (
          Math.abs(bunny.position.x - o.position.x) < 0.75 &&
          Math.abs(bunny.position.z - o.position.z) < 1.0 &&
          bunny.position.y < 1.4
        ) {
          running = false;
          onGameOver();
          return;
        }
        if (o.position.z > 9) { scene.remove(o); obstacles.splice(i, 1); }
      }

      // Move coins
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.position.z += speed;
        c.rotation.z += 0.07;
        if (
          Math.abs(bunny.position.x - c.position.x) < 0.7 &&
          Math.abs(bunny.position.z - c.position.z) < 0.8
        ) {
          emitParticles(c.position.clone());
          scene.remove(c);
          coins.splice(i, 1);
          coinCount++;
          continue;
        }
        if (c.position.z > 9) { scene.remove(c); coins.splice(i, 1); }
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.mesh.position.x += p.vx;
        p.mesh.position.y += p.vy;
        p.mesh.position.z += p.vz;
        p.vy -= 0.006;
        p.life -= 0.045;
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = p.life;
        (p.mesh.material as THREE.MeshStandardMaterial).transparent = true;
        if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
      }

      // Clouds drift
      for (const cloud of clouds) {
        cloud.position.z += 0.01;
        if (cloud.position.z > 12) cloud.position.z = -70;
      }

      // Spawn
      obstacleTimer -= dt;
      coinTimer -= dt;
      const oInt = Math.max(cfg.obstacleMin, cfg.obstacleStart - frame / 4000);
      const cInt = Math.max(cfg.coinMin, cfg.coinStart - frame / 6000);
      if (obstacleTimer <= 0) {
        obstacles.push(makeObstacle(Math.floor(Math.random() * 3)));
        obstacleTimer = oInt;
      }
      if (coinTimer <= 0) {
        const cl = Math.floor(Math.random() * 3);
        for (let i = 0; i < 3; i++) {
          if (Math.random() < 0.7) coins.push(makeCoin(cl, -32 - i * 2));
        }
        coinTimer = cInt;
      }

      score = Math.floor(frame / 5);
      onStats(score, coinCount);
    }

    renderer.render(scene, camera);
  }

  loop();

  function reset(config: DifficultyConfig = DIFFICULTY_CONFIGS.normal) {
    cfg = config;
    score = 0; coinCount = 0; frame = 0; speed = cfg.startSpeed;
    lane = 1; targetLaneX = LANES[1];
    isJumping = false; jumpVY = 0;
    obstacleTimer = 0; coinTimer = 0;
    [...obstacles].forEach(o => scene.remove(o)); obstacles.length = 0;
    [...coins].forEach(c => scene.remove(c)); coins.length = 0;
    [...particles].forEach(p => scene.remove(p.mesh)); particles.length = 0;
    bunny.position.set(LANES[1], 0.55, 0);
    clock.getDelta(); // reset delta
  }

  return {
    reset,
    pause() { running = false; },
    resume() { running = true; },
    moveLeft() { lane = Math.max(0, lane - 1); targetLaneX = LANES[lane]; },
    moveRight() { lane = Math.min(2, lane + 1); targetLaneX = LANES[lane]; },
    jump() { if (isJumping) return; isJumping = true; jumpVY = 0.24; },
    destroy() {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    },
  };
}

function makeDummyEngine() {
  return { reset() {}, pause() {}, resume() {}, moveLeft() {}, moveRight() {}, jump() {}, destroy() {} };
}
