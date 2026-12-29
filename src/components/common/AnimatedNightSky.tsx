import React, { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  isSparkle: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

export default function AnimatedNightSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const stars: Star[] = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.16,
      r: i % 9 === 0 ? 2.2 : 0.9 + Math.random() * 1.1,
      alpha: 0.3 + Math.random() * 0.6,
      twinkleSpeed: 0.012 + Math.random() * 0.02,
      phase: Math.random() * Math.PI * 2,
      isSparkle: i % 9 === 0,
    }));

    let meteors: Meteor[] = [];
    let nextMeteorAt = performance.now() + 1800 + Math.random() * 2500;

    const spawnMeteor = () => {
      const fromRight = Math.random() > 0.5;
      const angle = fromRight
        ? Math.PI * (0.72 + Math.random() * 0.18) // diagonal down-left
        : Math.PI * (0.12 + Math.random() * 0.18); // diagonal down-right
      const speed = 1.1 + Math.random() * 0.8;
      meteors.push({
        x: fromRight ? width * (0.45 + Math.random() * 0.55) : Math.random() * width * 0.55,
        y: Math.random() * height * 0.45,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 55 + Math.random() * 40,
        life: 0,
        maxLife: 120 + Math.random() * 50,
      });
    };

    const drawSparkle = (x: number, y: number, size: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.moveTo(0, -size * 2.2);
      ctx.quadraticCurveTo(0, 0, size * 2.2, 0);
      ctx.quadraticCurveTo(0, 0, 0, size * 2.2);
      ctx.quadraticCurveTo(0, 0, -size * 2.2, 0);
      ctx.quadraticCurveTo(0, 0, 0, -size * 2.2);
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Drifting & twinkling stars
      for (const s of stars) {
        s.x += s.vx;
        s.y += s.vy;
        s.phase += s.twinkleSpeed;

        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;
        if (s.y < -10) s.y = height + 10;
        if (s.y > height + 10) s.y = -10;

        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
        const a = s.alpha * twinkle;

        if (s.isSparkle) {
          drawSparkle(s.x, s.y, s.r, a);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(186, 230, 253, ${a.toFixed(3)})`;
          ctx.fill();
        }
      }

      // Randomized shooting stars
      if (now >= nextMeteorAt) {
        spawnMeteor();
        nextMeteorAt = now + 2600 + Math.random() * 4200;
      }

      meteors = meteors.filter((m) => m.life < m.maxLife);
      for (const m of meteors) {
        m.x += m.vx;
        m.y += m.vy;
        m.life += 1;

        const progress = m.life / m.maxLife;
        const opacity = Math.sin(progress * Math.PI) * 0.85;
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / mag) * m.length;
        const tailY = m.y - (m.vy / mag) * m.length;

        const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        grad.addColorStop(0.7, `rgba(147, 197, 253, ${(opacity * 0.6).toFixed(3)})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${opacity.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity.toFixed(3)})`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(tick);
    };

    animationId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
      aria-hidden="true"
    />
  );
}
