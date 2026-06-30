import { useEffect, useRef, useState, useCallback } from "react";

type GameState = "loading" | "menu" | "playing" | "gameover";

interface GameStats {
  score: number;
  coins: number;
  highScore: number;
}

export default function BunnyGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReturnType<typeof createEngine> | null>(null);
  const [gameState, setGameState] = useState<GameState>("loading");
  const [stats, setStats] = useState<GameStats>({ score: 0, coins: 0, highScore: 0 });
  const highScoreRef = useRef(0);

  const onStats = useCallback((score: number, coins: number) => {
    setStats(prev => {
      const newHigh = Math.max(prev.highScore, score);
      highScoreRef.current = newHigh;
      return { score, coins, highScore: newHigh };
    });
  }, []);

  const onGameOver = useCallback(() => {
    setGameState("gameover");
  }, []);

  // Load
  useEffect(() => {
    const t = setTimeout(() => setGameState("menu"), 1600);
    return () => clearTimeout(t);
  }, []);

  // Init engine once
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = createEngine(canvasRef.current, onStats, onGameOver);
    engineRef.current = engine;
    return () => engine.destroy();
  }, [onStats, onGameOver]);

  // Resize
  useEffect(() => {
    const resize = () => {
      if (!canvasRef.current) return;
      canvasRef.current.width = window.innerWidth;
      canvasRef.current.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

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

  // Sync engine with game state
  useEffect(() => {
    if (gameState === "playing") engineRef.current?.resume();
    else engineRef.current?.pause();
  }, [gameState]);

  const handleStart = () => {
    engineRef.current?.reset();
    setStats(s => ({ ...s, score: 0, coins: 0 }));
    setGameState("playing");
    setTimeout(() => engineRef.current?.resume(), 10);
  };

  return (
    <div style={{ width: "100%", height: "100vh", overflow: "hidden", position: "relative", fontFamily: "'Segoe UI', Helvetica, Arial, sans-serif" }}>
      {/* Canvas */}
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />

      {/* LOADING */}
      {gameState === "loading" && (
        <div style={overlay("linear-gradient(160deg,#ffb6d9 0%,#ffd6ea 50%,#fff0f8 100%)")}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 80, lineHeight: 1, animation: "bunnyBounce 0.7s ease-in-out infinite alternate" }}>🐰</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: "#b5387a", marginTop: 16, letterSpacing: 1 }}>Bunny Run</div>
            <div style={{ marginTop: 12, color: "#d47aaa", fontSize: 15 }}>Loading kawaii world…</div>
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
        <div style={overlay("radial-gradient(ellipse at 50% 40%, #ffb6d9 0%, #ffd6ea 45%, #fff0f8 100%)")}>
          <div style={{ textAlign: "center", padding: "0 24px" }}>
            <div style={{ fontSize: 88, lineHeight: 1, animation: "bunnyBounce 1.2s ease-in-out infinite alternate" }}>🐰</div>
            <h1 style={{ fontSize: 48, fontWeight: 900, color: "#b5387a", margin: "12px 0 4px", textShadow: "0 3px 12px rgba(181,56,122,0.25)" }}>
              Bunny Run
            </h1>
            <p style={{ color: "#d47aaa", fontSize: 15, margin: "0 0 28px" }}>Collect coins · Dodge obstacles!</p>
            {stats.highScore > 0 && (
              <div style={{ background: "rgba(255,105,180,0.13)", border: "1.5px solid rgba(255,105,180,0.25)", borderRadius: 14, padding: "7px 22px", marginBottom: 22, display: "inline-block", color: "#b5387a", fontSize: 14, fontWeight: 700 }}>
                🏆 Best: {stats.highScore}
              </div>
            )}
            <button onClick={handleStart} style={primaryBtn}>▶ Play</button>
            <div style={{ marginTop: 28, color: "#c8799e", fontSize: 13, lineHeight: 2.1 }}>
              <div>⬅ ➡ arrow keys / A D — move lanes</div>
              <div>⬆ Space / W — jump</div>
              <div>📱 Tap the buttons below on mobile</div>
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
            <div style={{ display: "flex", justifyContent: "center", gap: 0 }}>
              {[["⭐", stats.score, "Score"], ["🪙", stats.coins, "Coins"], ["🏆", stats.highScore, "Best"]].map(([icon, val, label], i, arr) => (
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

/* ====================================================================
   2D CANVAS GAME ENGINE
   ==================================================================== */

const LANE_COUNT = 3;
const GROUND_RATIO = 0.72; // y position of the ground as fraction of canvas height

function createEngine(
  canvas: HTMLCanvasElement,
  onStats: (score: number, coins: number) => void,
  onGameOver: () => void
) {
  let running = false;
  let animId = 0;
  let score = 0;
  let coinCount = 0;
  let lane = 1;
  let targetLane = 1;
  let playerX = 0;
  let playerY = 0;
  let jumpVY = 0;
  let isJumping = false;
  let frame = 0;
  let speed = 3.5;
  let obstacleTimer = 0;
  let coinTimer = 0;
  let bgOffset = 0;
  let lastTime = 0;

  const obstacles: { x: number; y: number; w: number; h: number; color: string; type: number }[] = [];
  const coinObjs: { x: number; y: number; r: number; collected: boolean }[] = [];
  const particles: { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number }[] = [];
  const clouds: { x: number; y: number; w: number; speed: number }[] = [];
  const trees: { x: number; y: number; size: number; color: string }[] = [];
  const stars: { x: number; y: number; size: number; twinkle: number }[] = [];

  // Init decorations
  for (let i = 0; i < 12; i++) {
    clouds.push({ x: Math.random() * 2000, y: 40 + Math.random() * 120, w: 60 + Math.random() * 100, speed: 0.2 + Math.random() * 0.4 });
  }
  for (let i = 0; i < 20; i++) {
    trees.push({ x: Math.random() * 2000, y: 0, size: 30 + Math.random() * 40, color: ["#ffaacc", "#ffccaa", "#aaccff", "#ccffcc"][Math.floor(Math.random() * 4)] });
  }
  for (let i = 0; i < 40; i++) {
    stars.push({ x: Math.random() * 2000, y: 20 + Math.random() * 160, size: 1 + Math.random() * 2, twinkle: Math.random() * Math.PI * 2 });
  }

  function getLanes(w: number, h: number) {
    const trackW = Math.min(w * 0.55, 420);
    const cx = w / 2;
    return [
      cx - trackW / 3,
      cx,
      cx + trackW / 3,
    ];
  }

  function groundY(h: number) { return h * GROUND_RATIO; }

  function reset() {
    score = 0;
    coinCount = 0;
    lane = 1;
    targetLane = 1;
    frame = 0;
    speed = 3.5;
    obstacleTimer = 0;
    coinTimer = 0;
    isJumping = false;
    jumpVY = 0;
    obstacles.length = 0;
    coinObjs.length = 0;
    particles.length = 0;
    lastTime = 0;
  }

  function spawnObstacle(w: number, h: number) {
    const lanes = getLanes(w, h);
    const gy = groundY(h);
    const obsLane = Math.floor(Math.random() * LANE_COUNT);
    const type = Math.floor(Math.random() * 3); // 0=box 1=spike 2=big
    const sizes = [[28, 36], [22, 44], [38, 28]];
    const colors = ["#ff4477", "#ff6633", "#cc2255"];
    const [ow, oh] = sizes[type];
    obstacles.push({
      x: lanes[obsLane],
      y: gy - oh / 2,
      w: ow, h: oh,
      color: colors[type],
      type,
    });
  }

  function spawnCoins(w: number, h: number) {
    const lanes = getLanes(w, h);
    const gy = groundY(h);
    const coinLane = Math.floor(Math.random() * LANE_COUNT);
    const count = 2 + Math.floor(Math.random() * 3);
    const startX = lanes[coinLane];
    for (let i = 0; i < count; i++) {
      coinObjs.push({ x: startX + (w * 0.4), y: gy - 30 - i * 28, r: 10, collected: false });
    }
  }

  function emitParticles(x: number, y: number, color: string) {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 2 + Math.random() * 3;
      particles.push({ x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 2, life: 1, color, r: 3 + Math.random() * 4 });
    }
  }

  function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    const h = w * 0.45;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - w * 0.25, cy + h * 0.1, w * 0.32, h * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.28, cy + h * 0.1, w * 0.28, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
    const trunkH = size * 0.6;
    const trunkW = size * 0.15;
    ctx.fillStyle = "#d4956a";
    ctx.fillRect(x - trunkW / 2, y - trunkH, trunkW, trunkH);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y - trunkH - size * 0.35, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
    // small flowers
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * size * 0.2, y - trunkH - size * 0.35 + Math.sin(a) * size * 0.18, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBunny(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, t: number) {
    const s = scale;
    ctx.save();
    ctx.translate(x, y);

    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 18 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // idle bob offset
    const bob = isJumping ? 0 : Math.sin(t * 6) * 1.5;

    // tail
    ctx.fillStyle = "#fff0f5";
    ctx.beginPath();
    ctx.arc(-14 * s, (bob - 6) * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();

    // body
    ctx.fillStyle = "#fff0f5";
    ctx.beginPath();
    ctx.ellipse(0, (bob) * s, 16 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // tummy
    ctx.fillStyle = "rgba(255,200,220,0.5)";
    ctx.beginPath();
    ctx.ellipse(2 * s, (bob + 2) * s, 9 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // head
    ctx.fillStyle = "#fff0f5";
    ctx.beginPath();
    ctx.arc(6 * s, (bob - 18) * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();

    // ears
    for (const [ex, rot] of [[-3, -0.18], [10, 0.18]] as [number, number][]) {
      ctx.save();
      ctx.translate((6 + ex) * s, (bob - 28) * s);
      ctx.rotate(rot);
      ctx.fillStyle = "#fff0f5";
      ctx.beginPath();
      ctx.ellipse(0, 0, 5 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffb6c8";
      ctx.beginPath();
      ctx.ellipse(0, 0, 3 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // eyes
    ctx.fillStyle = "#2a1a2a";
    ctx.beginPath();
    ctx.arc(3 * s, (bob - 19) * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11 * s, (bob - 19) * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
    // eye shine
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(4.2 * s, (bob - 20) * s, 1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(12.2 * s, (bob - 20) * s, 1 * s, 0, Math.PI * 2);
    ctx.fill();

    // nose
    ctx.fillStyle = "#ff99bb";
    ctx.beginPath();
    ctx.arc(7 * s, (bob - 16) * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();

    // blush
    ctx.fillStyle = "rgba(255,120,160,0.3)";
    ctx.beginPath();
    ctx.ellipse(1 * s, (bob - 16) * s, 4 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(13 * s, (bob - 16) * s, 4 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // legs running anim
    const legSwing = isJumping ? 0 : Math.sin(t * 12) * 0.4;
    for (const [lx, dir] of [[-5 * s, 1], [5 * s, -1]]) {
      ctx.save();
      ctx.translate(lx, (bob + 11) * s);
      ctx.rotate(legSwing * (dir as number));
      ctx.fillStyle = "#fff0f5";
      ctx.beginPath();
      ctx.roundRect(-3 * s, 0, 6 * s, 10 * s, 3 * s);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawObstacle(ctx: CanvasRenderingContext2D, o: typeof obstacles[0], t: number) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.type === 1) {
      // spike / cactus shape
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.moveTo(0, -o.h / 2);
      ctx.lineTo(o.w / 2, o.h / 2);
      ctx.lineTo(-o.w / 2, o.h / 2);
      ctx.closePath();
      ctx.fill();
      // inner
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.beginPath();
      ctx.moveTo(0, -o.h / 2 + 6);
      ctx.lineTo(o.w / 3, o.h / 2 - 4);
      ctx.lineTo(-o.w / 3, o.h / 2 - 4);
      ctx.closePath();
      ctx.fill();
    } else if (o.type === 2) {
      // star/diamond
      ctx.rotate(t * 2);
      ctx.fillStyle = o.color;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 2) * i);
        ctx.beginPath();
        ctx.moveTo(0, -o.h / 2);
        ctx.lineTo(o.w / 4, 0);
        ctx.lineTo(0, o.h / 2);
        ctx.lineTo(-o.w / 4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else {
      // box with face
      const r = 6;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, r);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.beginPath();
      ctx.roundRect(-o.w / 2 + 2, -o.h / 2 + 2, o.w / 2 - 2, o.h / 2 - 2, 4);
      ctx.fill();
      // X eyes
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      const ey = -o.h / 6;
      for (const ex of [-o.w / 5, o.w / 5]) {
        ctx.beginPath();
        ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4);
        ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCoin(ctx: CanvasRenderingContext2D, c: typeof coinObjs[0], t: number) {
    if (c.collected) return;
    ctx.save();
    ctx.translate(c.x, c.y);
    // spinning effect
    const scaleX = Math.abs(Math.cos(t * 5 + c.x * 0.01));
    ctx.scale(scaleX, 1);
    // glow
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, c.r * 1.8);
    grd.addColorStop(0, "rgba(255,220,0,0.4)");
    grd.addColorStop(1, "rgba(255,220,0,0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.8, 0, Math.PI * 2);
    ctx.fill();
    // coin body
    ctx.fillStyle = "#ffdd00";
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffaa00";
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function loop(ts: number) {
    animId = requestAnimationFrame(loop);
    const w = canvas.width;
    const h = canvas.height;
    const dt = lastTime ? Math.min((ts - lastTime) / 16.67, 3) : 1;
    lastTime = ts;
    const t = ts / 1000;

    const ctx = canvas.getContext("2d")!;
    const lanes = getLanes(w, h);
    const gy = groundY(h);

    // ---- SKY ----
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#ffc2e0");
    sky.addColorStop(0.5, "#ffd6ea");
    sky.addColorStop(1, "#ffe8f4");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // stars (twinkle)
    for (const s of stars) {
      const alpha = 0.3 + 0.3 * Math.sin(t * 1.5 + s.twinkle);
      ctx.fillStyle = `rgba(255,150,200,${alpha})`;
      ctx.beginPath();
      ctx.arc((s.x - bgOffset * 0.05) % w, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // clouds
    for (const c of clouds) {
      c.x -= c.speed * dt;
      if (c.x + c.w < 0) c.x = w + c.w;
      drawCloud(ctx, c.x, c.y, c.w);
    }

    // trees (background)
    for (const tr of trees) {
      tr.x -= 0.8 * dt;
      if (tr.x < -60) tr.x = w + 60;
      const treeY = gy;
      drawTree(ctx, tr.x, treeY, tr.size, tr.color);
    }

    // ground
    const trackW = Math.min(w * 0.55, 420);
    const trackL = w / 2 - trackW / 2;
    const trackR = w / 2 + trackW / 2;
    // side grass
    ctx.fillStyle = "#ffc8e4";
    ctx.fillRect(0, gy, w, h - gy);
    // track
    const trackGrd = ctx.createLinearGradient(trackL, 0, trackR, 0);
    trackGrd.addColorStop(0, "#ffb0d4");
    trackGrd.addColorStop(0.5, "#f8b4d4");
    trackGrd.addColorStop(1, "#ffb0d4");
    ctx.fillStyle = trackGrd;
    ctx.fillRect(trackL, gy, trackW, h - gy);

    // lane lines
    bgOffset = (bgOffset + speed * dt * 0.5) % 60;
    ctx.strokeStyle = "rgba(255,180,210,0.6)";
    ctx.lineWidth = 2;
    ctx.setLineDash([24, 12]);
    ctx.lineDashOffset = -bgOffset;
    for (let i = 1; i < LANE_COUNT; i++) {
      const lx = trackL + (trackW / LANE_COUNT) * i;
      ctx.beginPath();
      ctx.moveTo(lx, gy);
      ctx.lineTo(lx, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // ground edge shadow
    const groundShadow = ctx.createLinearGradient(0, gy - 10, 0, gy + 8);
    groundShadow.addColorStop(0, "rgba(180,50,120,0.10)");
    groundShadow.addColorStop(1, "transparent");
    ctx.fillStyle = groundShadow;
    ctx.fillRect(0, gy - 10, w, 18);

    if (running) {
      frame++;
      speed = 3.5 + Math.min(frame / 600, 4);

      // Move player X
      playerX += (lanes[targetLane] - playerX) * 0.16 * dt;

      // Jump
      if (isJumping) {
        playerY += jumpVY * dt;
        jumpVY += 0.7 * dt;
        if (playerY >= 0) {
          playerY = 0;
          isJumping = false;
          jumpVY = 0;
        }
      }

      // Spawn
      obstacleTimer -= dt;
      coinTimer -= dt;
      const obInterval = Math.max(55, 120 - frame / 12);
      const coInterval = Math.max(45, 100 - frame / 18);
      if (obstacleTimer <= 0) { spawnObstacle(w, h); obstacleTimer = obInterval; }
      if (coinTimer <= 0) { spawnCoins(w, h); coinTimer = coInterval; }

      // Move obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= speed * dt;
        // collision
        const px = playerX;
        const py = gy + playerY - 22;
        const o = obstacles[i];
        if (Math.abs(px - o.x) < (o.w / 2 + 12) && Math.abs(py - o.y) < (o.h / 2 + 10)) {
          running = false;
          onGameOver();
          return;
        }
        if (obstacles[i].x < trackL - 60) obstacles.splice(i, 1);
      }

      // Move coins
      for (let i = coinObjs.length - 1; i >= 0; i--) {
        coinObjs[i].x -= speed * dt;
        if (!coinObjs[i].collected) {
          const dx = playerX - coinObjs[i].x;
          const dy = (gy + playerY - 22) - coinObjs[i].y;
          if (Math.sqrt(dx * dx + dy * dy) < coinObjs[i].r + 18) {
            coinObjs[i].collected = true;
            coinCount++;
            emitParticles(coinObjs[i].x, coinObjs[i].y, "#ffdd00");
          }
        }
        if (coinObjs[i].x < trackL - 60) coinObjs.splice(i, 1);
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.15 * dt;
        p.life -= 0.04 * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      score = Math.floor(frame / 5);
      onStats(score, coinCount);
    }

    // Draw coins
    for (const c of coinObjs) drawCoin(ctx, c, t);

    // Draw obstacles
    for (const o of obstacles) drawObstacle(ctx, o, t);

    // Draw particles
    for (const p of particles) {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw player
    const pScale = Math.min(w, h) / 420;
    drawBunny(ctx, playerX, gy + playerY, pScale, t);

    // Score ribbon (while playing)
    if (running) {
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(0, h - 6, (score / Math.max(score, 500)) * w, 6);
    }
  }

  animId = requestAnimationFrame(loop);

  return {
    reset,
    pause() { running = false; },
    resume() {
      running = true;
      const w = canvas.width;
      const h = canvas.height;
      const lanes = getLanes(w, h);
      playerX = lanes[1];
      playerY = 0;
    },
    moveLeft() {
      targetLane = Math.max(0, targetLane - 1);
    },
    moveRight() {
      targetLane = Math.min(LANE_COUNT - 1, targetLane + 1);
    },
    jump() {
      if (isJumping || playerY < -2) return;
      isJumping = true;
      jumpVY = -16;
    },
    destroy() {
      cancelAnimationFrame(animId);
    },
  };
}
