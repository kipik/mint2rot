import React, { useEffect, useRef } from 'react';

export type AmbientMood =
  | 'title'
  | 'sanctum'
  | 'duel'
  | 'resonance'
  | 'danger'
  | 'limbo'
  | 'victory'
  | 'defeat';

interface AmbientCanvasProps {
  mood: AmbientMood;
  intensity?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  colorIdx: number;
}

const MOOD_PALETTES: Record<
  AmbientMood,
  {
    colors: string[];
    count: number;
    speedY: [number, number];
    sizeRange: [number, number];
    alphaRange: [number, number];
  }
> = {
  title: {
    colors: ['242, 207, 108', '250, 230, 168', '163, 116, 255'],
    count: 50,
    speedY: [-0.28, -0.09],
    sizeRange: [1.1, 2.8],
    alphaRange: [0.16, 0.55],
  },
  sanctum: {
    colors: ['242, 207, 108', '197, 145, 36', '199, 166, 255'],
    count: 46,
    speedY: [-0.22, -0.07],
    sizeRange: [1.0, 2.5],
    alphaRange: [0.14, 0.48],
  },
  duel: {
    colors: ['242, 207, 108', '251, 146, 60', '163, 116, 255'],
    count: 48,
    speedY: [-0.42, -0.14],
    sizeRange: [1.1, 2.6],
    alphaRange: [0.18, 0.52],
  },
  resonance: {
    colors: ['250, 230, 168', '242, 207, 108', '251, 191, 36'],
    count: 64,
    speedY: [-0.72, -0.26],
    sizeRange: [1.3, 3.2],
    alphaRange: [0.28, 0.72],
  },
  danger: {
    colors: ['224, 79, 95', '251, 113, 133', '245, 158, 11'],
    count: 58,
    speedY: [-0.55, -0.2],
    sizeRange: [1.2, 3.0],
    alphaRange: [0.22, 0.62],
  },
  limbo: {
    colors: ['251, 146, 60', '163, 116, 255', '224, 79, 95', '242, 207, 108'],
    count: 68,
    speedY: [-0.36, -0.11],
    sizeRange: [1.1, 3.0],
    alphaRange: [0.2, 0.58],
  },
  victory: {
    colors: ['250, 230, 168', '242, 207, 108', '110, 231, 183'],
    count: 62,
    speedY: [-0.65, -0.22],
    sizeRange: [1.4, 3.3],
    alphaRange: [0.26, 0.74],
  },
  defeat: {
    colors: ['161, 161, 170', '113, 113, 122', '184, 43, 59'],
    count: 44,
    speedY: [0.16, 0.45],
    sizeRange: [1.2, 2.8],
    alphaRange: [0.14, 0.42],
  },
};

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createParticle(
  width: number,
  height: number,
  mood: AmbientMood,
  spawnAnywhere = true,
  streamIdx = 0
): Particle {
  const cfg = MOOD_PALETTES[mood];
  const fallsDown = cfg.speedY[0] > 0;
  const isLimboDrift = mood === 'limbo' && streamIdx % 2 === 1;

  if (isLimboDrift) {
    return {
      x: spawnAnywhere ? Math.random() * width : -20,
      y: Math.random() * height,
      vx: randBetween(0.28, 0.65),
      vy: randBetween(-0.05, 0.05),
      size: randBetween(1.4, 3.1),
      alpha: randBetween(0.16, 0.44),
      phase: Math.random() * Math.PI * 2,
      swayAmp: randBetween(0.08, 0.24),
      swayFreq: randBetween(0.01, 0.025),
      colorIdx: streamIdx % 4 === 1 ? 1 : 3, // ether violet & pale gold
    };
  }

  return {
    x: Math.random() * width,
    y: spawnAnywhere
      ? Math.random() * height
      : fallsDown
        ? -12
        : height + 12,
    vx: randBetween(-0.12, 0.12),
    vy: randBetween(cfg.speedY[0], cfg.speedY[1]),
    size: randBetween(cfg.sizeRange[0], cfg.sizeRange[1]),
    alpha: randBetween(cfg.alphaRange[0], cfg.alphaRange[1]),
    phase: Math.random() * Math.PI * 2,
    swayAmp: randBetween(0.12, 0.48),
    swayFreq: randBetween(0.008, 0.022),
    colorIdx:
      mood === 'limbo'
        ? streamIdx % 4 === 0
          ? 0
          : 2 // sulfur amber & blood
        : Math.floor(Math.random() * cfg.colors.length),
  };
}

export const AmbientCanvas: React.FC<AmbientCanvasProps> = ({
  mood,
  intensity = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moodRef = useRef<AmbientMood>(mood);
  const intensityRef = useRef<number>(intensity);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let currentMood = moodRef.current;
    const targetCount = (m: AmbientMood) =>
      Math.max(18, Math.round(MOOD_PALETTES[m].count * intensityRef.current));

    let particles: Particle[] = Array.from(
      { length: targetCount(currentMood) },
      (_, idx) => createParticle(width, height, currentMood, true, idx)
    );

    let rafId = 0;
    let tick = 0;
    let running = !document.hidden;

    const render = () => {
      if (!running) return;
      tick += 1;
      const nextMood = moodRef.current;
      if (nextMood !== currentMood) {
        currentMood = nextMood;
        const desired = targetCount(currentMood);
        if (currentMood === 'limbo') {
          particles = Array.from({ length: desired }, (_, idx) =>
            createParticle(width, height, 'limbo', true, idx)
          );
        } else {
          if (particles.length > desired) {
            particles = particles.slice(0, desired);
          } else {
            while (particles.length < desired) {
              particles.push(
                createParticle(
                  width,
                  height,
                  currentMood,
                  true,
                  particles.length
                )
              );
            }
          }
          // Softly steer existing particles toward the new mood velocity
          const cfg = MOOD_PALETTES[currentMood];
          for (const p of particles) {
            p.vx = randBetween(-0.12, 0.12);
            p.vy = randBetween(cfg.speedY[0], cfg.speedY[1]);
            p.colorIdx = Math.floor(Math.random() * cfg.colors.length);
          }
        }
      }

      const palette = MOOD_PALETTES[currentMood].colors;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const isLimboDrift = currentMood === 'limbo' && i % 2 === 1;
        if (isLimboDrift) {
          p.x += p.vx;
          p.y += p.vy + Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
        } else {
          p.x += p.vx + Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
          p.y += p.vy;
        }

        const outTop = p.vy < 0 && p.y < -18;
        const outBottom = p.vy > 0 && p.y > height + 18;
        const outRight = isLimboDrift && p.x > width + 24;
        if (outTop || outBottom || outRight || p.x < -28) {
          particles[i] = createParticle(width, height, currentMood, false, i);
          continue;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(tick * 0.03 + p.phase);
        const a = Math.min(1, p.alpha * twinkle);
        const rgb = palette[p.colorIdx % palette.length];
        const haloScale = isLimboDrift ? 3.4 : 2.6;

        // Outer soft halo
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * haloScale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${(a * (isLimboDrift ? 0.14 : 0.16)).toFixed(3)})`;
        ctx.fill();

        // Crisp luminous core
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(rafId);
      } else if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = window.requestAnimationFrame(render);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
};
