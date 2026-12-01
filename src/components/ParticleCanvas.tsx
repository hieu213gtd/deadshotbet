import { memo, useCallback, useEffect, useRef } from 'react';
import { CannonAim, ShellType, SkinId } from '../types/game';
import { ParticleEngine } from '../utils/ParticleEngine';

interface ParticleCanvasProps {
  variant: 'arena' | 'lobby';
  skin: SkinId;
  aim: CannonAim;
  isChaos?: boolean;
  isBlazing?: boolean;
  allInArmed?: boolean;
  lastShotEffect: { id: number; shell: ShellType; shockwave?: boolean } | null;
  gunAnchorRef?: React.RefObject<HTMLDivElement | null>;
  lookOffsetRef?: React.MutableRefObject<{ x: number; y: number }>;
  zIndexClass?: string;
}

export const ParticleCanvas = memo(function ParticleCanvas({
  variant,
  skin,
  aim,
  isChaos = false,
  isBlazing = false,
  allInArmed = false,
  lastShotEffect,
  gunAnchorRef,
  lookOffsetRef,
  zIndexClass = 'z-[18]',
}: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ParticleEngine | null>(null);
  const lastShotIdRef = useRef<number>(0);

  const measureGunMetrics = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return { cx: 640, cy: 360, scale: 1 };
    const fallbackW = canvas.clientWidth || 1280;
    const fallbackH = canvas.clientHeight || 720;

    if (gunAnchorRef?.current) {
      const canvasRect = canvas.getBoundingClientRect();
      if (canvasRect.width > 0 && canvasRect.height > 0) {
        const gunRect = gunAnchorRef.current.getBoundingClientRect();
        const scaleX = fallbackW / canvasRect.width;
        const scaleY = fallbackH / canvasRect.height;
        const cx = (gunRect.left + gunRect.width * 0.5 - canvasRect.left) * scaleX;
        const cy = (gunRect.top + gunRect.height * 0.5 - canvasRect.top) * scaleY;
        const localGunW = gunRect.width * scaleX;
        const scale = Math.max(
          0.65,
          Math.min(1.65, (aim === 'neutral' ? localGunW : gunRect.height * scaleY) / 324)
        );
        return { cx, cy, scale };
      }
    }

    return {
      cx: fallbackW * 0.5,
      cy: variant === 'lobby' ? fallbackH * 0.45 : fallbackH * 0.5,
      scale: variant === 'lobby' ? 1.45 : 1.0,
    };
  }, [aim, gunAnchorRef, variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ParticleEngine(canvas);
    engine.setLookOffsetRef(lookOffsetRef);
    engineRef.current = engine;

    const handleResize = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || window.innerWidth;
      const h = parent?.clientHeight || window.innerHeight;
      engine.resize(w, h);
      const metrics = measureGunMetrics();
      engine.updateConfig({
        gunCenterX: metrics.cx,
        gunCenterY: metrics.cy,
        gunScale: metrics.scale,
      });
    };

    handleResize();
    engine.start();

    const ro = new ResizeObserver(handleResize);
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      engine.stop();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    engineRef.current?.setLookOffsetRef(lookOffsetRef);
  }, [lookOffsetRef]);

  // Sync reactive game state props
  useEffect(() => {
    const metrics = measureGunMetrics();
    engineRef.current?.updateConfig({
      variant,
      skin,
      aim,
      isChaos,
      isBlazing,
      allInArmed,
      gunCenterX: metrics.cx,
      gunCenterY: metrics.cy,
      gunScale: metrics.scale,
    });
  }, [variant, skin, aim, isChaos, isBlazing, allInArmed, measureGunMetrics]);

  // Trigger shot particles (muzzle flame, velocity sparks, curling smoke, shockwave, bouncing 12-gauge shell)
  useEffect(() => {
    if (!lastShotEffect || lastShotEffect.id === lastShotIdRef.current) return;
    lastShotIdRef.current = lastShotEffect.id;
    const metrics = measureGunMetrics();
    engineRef.current?.updateConfig({
      gunCenterX: metrics.cx,
      gunCenterY: metrics.cy,
      gunScale: metrics.scale,
      aim,
    });
    engineRef.current?.emitShot(
      lastShotEffect.shell,
      Boolean(lastShotEffect.shockwave),
      aim
    );
  }, [lastShotEffect, aim, measureGunMetrics]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none ${zIndexClass}`}
    />
  );
});
