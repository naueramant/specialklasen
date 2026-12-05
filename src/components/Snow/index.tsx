import { useEffect, useRef, useState } from 'react';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  d: number;
  opacity: number;
  layer: number;
}

interface DecemberSnowProps {
  flakeCount?: number;
  /** RGB values without alpha, e.g. "255, 255, 255" */
  rgbColor?: string;
  forceShow?: boolean;
}

const LAYERS = 4;

export default function DecemberSnow({ flakeCount = 90, rgbColor = '255, 255, 255', forceShow = false }: DecemberSnowProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const isDecember = new Date().getMonth() === 11;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setShouldRender((isDecember || forceShow) && !prefersReducedMotion);
  }, [forceShow]);

  useEffect(() => {
    if (!shouldRender) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    let animationFrameId: number;

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('resize', handleResize);

    // Precompute layer opacities from far (0.15) to close (0.85)
    const layerAlphas = Array.from({ length: LAYERS }, (_, i) => 0.15 + (i / (LAYERS - 1)) * 0.7);

    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => {
      // Depth factor: 0 = furthest away, 1 = closest
      const depth = Math.random();
      const layer = Math.min(LAYERS - 1, Math.floor(depth * LAYERS));

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + depth * 3, // 1px (far) to 4px (close)
        d: 0.4 + depth * 1.4, // Slower when far, faster when close
        opacity: layerAlphas[layer],
        layer,
      };
    });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw one batched path per depth layer
      for (let layer = 0; layer < LAYERS; layer++) {
        ctx.fillStyle = `rgba(${rgbColor}, ${layerAlphas[layer]})`;
        ctx.beginPath();

        for (const f of flakes) {
          if (f.layer !== layer) continue;
          ctx.moveTo(f.x, f.y);
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        }

        ctx.fill();
      }

      // Update positions
      for (const f of flakes) {
        f.y += f.d;
        f.x += Math.sin(f.y * 0.01) * (0.2 + f.r * 0.1);

        if (f.y > height) {
          f.y = -5;
          f.x = Math.random() * width;
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [shouldRender, flakeCount, rgbColor]);

  if (!shouldRender) return null;

  return (
    <canvas
      ref={canvasRef}
      tabIndex={-1}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 999999,
      }}
    />
  );
}
