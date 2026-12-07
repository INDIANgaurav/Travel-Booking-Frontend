import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Custom procedural Three.js Hero background — zero external images needed.
 * Renders twinkling night-sky stars and a flowing 3D horizon particle wave.
 */
export default function HeroThreeBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let cancelled = false;
    let cleanupFn: (() => void) | undefined;

    // Defer WebGL initialization slightly so initial Hero text & search bar paint at 0ms without stutter
    const startTimer = window.setTimeout(() => {
      if (cancelled || !container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || 560;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.opacity = '0';
      renderer.domElement.style.transition = 'opacity 600ms ease-out';
      container.appendChild(renderer.domElement);
      requestAnimationFrame(() => {
        if (!cancelled) renderer.domElement.style.opacity = '1';
      });

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 220);
      camera.position.set(0, 5.5, 30);
      camera.lookAt(0, 0.5, 0);

      // Soft radial glow sprite texture
      const spriteCanvas = document.createElement('canvas');
      spriteCanvas.width = 64;
      spriteCanvas.height = 64;
      const ctx = spriteCanvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.35, 'rgba(186,230,253,0.75)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }
      const glowTexture = new THREE.CanvasTexture(spriteCanvas);

      // 1. Evenly Distributed Twinkling Sky Starfield
      const starCount = 160;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const half = i % 2 === 0 ? -1 : 1;
        starPos[i * 3] = half * (2 + Math.random() * 40);
        starPos[i * 3 + 1] = Math.random() * 22 - 2;
        starPos[i * 3 + 2] = -14 - Math.random() * 18;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const starMat = new THREE.PointsMaterial({
        size: 0.34,
        map: glowTexture,
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      // 2. Flowing 3D Horizon Particle Wave (lightweight 30x16 grid for 60 FPS)
      const cols = 30;
      const rows = 16;
      const particleCount = cols * rows;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const baseCoords: Array<{ x: number; z: number }> = [];

      const palette = [
        new THREE.Color('#38bdf8'),
        new THREE.Color('#818cf8'),
        new THREE.Color('#bae6fd'),
        new THREE.Color('#fbbf24'),
      ];

      let ptr = 0;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const x = (ix - cols / 2) * 2.1;
          const z = (iz - rows / 2) * 2.1;
          baseCoords.push({ x, z });

          positions[ptr * 3] = x;
          positions[ptr * 3 + 1] = -4.5;
          positions[ptr * 3 + 2] = z;

          const c = (ix + iz) % 13 === 0 ? palette[3] : palette[(ix + iz) % 3];
          colors[ptr * 3] = c.r;
          colors[ptr * 3 + 1] = c.g;
          colors[ptr * 3 + 2] = c.b;
          ptr++;
        }
      }

      const waveGeo = new THREE.BufferGeometry();
      waveGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      waveGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const waveMat = new THREE.PointsMaterial({
        size: 0.5,
        map: glowTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const wavePoints = new THREE.Points(waveGeo, waveMat);
      wavePoints.rotation.x = 0.08;
      scene.add(wavePoints);

      // Subtle mouse parallax
      let targetMouseX = 0;
      let targetMouseY = 0;
      const handleMouseMove = (e: MouseEvent) => {
        targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('mousemove', handleMouseMove, { passive: true });

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || 560;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      let rafId = 0;
      const clock = new THREE.Clock();

      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (document.hidden) return;
        const elapsed = prefersReducedMotion ? 0 : clock.getElapsedTime();

        starMat.opacity = 0.62 + Math.sin(elapsed * 1.3) * 0.14;

        const posAttr = waveGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          const { x, z } = baseCoords[i];
          const y =
            Math.sin(x * 0.22 + elapsed * 1.1) * 1.1 +
            Math.cos(z * 0.28 + elapsed * 0.9) * 0.9 -
            4.6;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;

        camera.position.x += (targetMouseX * 2.2 - camera.position.x) * 0.035;
        camera.position.y += (5.5 - targetMouseY * 1.1 - camera.position.y) * 0.035;
        camera.lookAt(0, 1.0, 0);

        renderer.render(scene, camera);
      };

      animate();

      cleanupFn = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('mousemove', handleMouseMove);
        resizeObserver.disconnect();
        starGeo.dispose();
        starMat.dispose();
        waveGeo.dispose();
        waveMat.dispose();
        glowTexture.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      cleanupFn?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 z-[2] pointer-events-none"
    />
  );
}
