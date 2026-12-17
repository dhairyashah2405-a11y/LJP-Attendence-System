import React, { useEffect, useState, useRef } from 'react';

/**
 * AnimatedCounter component for smooth number count-up transitions
 * @param {number} value - The target number to count up to
 * @param {number} duration - Animation duration in ms (default 1200ms)
 * @param {number} decimals - Number of decimal places (default 0)
 * @param {string} prefix - Optional text prefix (e.g. "+", "$")
 * @param {string} suffix - Optional text suffix (e.g. "%", " classes")
 * @param {string} className - Optional styling classes
 * @param {number} triggerKey - Optional key to force re-running the animation from 0
 */
export const AnimatedCounter = ({
  value = 0,
  duration = 1200,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  triggerKey = 0
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const startValRef = useRef(0);
  const animFrameRef = useRef(null);

  useEffect(() => {
    const target = Number(value) || 0;
    const start = triggerKey ? 0 : startValRef.current;
    const startTime = performance.now();

    // Cubic ease-out function: 1 - Math.pow(1 - t, 3)
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const updateCounter = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);
      
      const current = start + (target - start) * easedProgress;
      setDisplayValue(current);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(updateCounter);
      } else {
        setDisplayValue(target);
        startValRef.current = target;
      }
    };

    animFrameRef.current = requestAnimationFrame(updateCounter);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [value, duration, triggerKey]);

  const formatted = decimals > 0 
    ? displayValue.toFixed(decimals) 
    : Math.round(displayValue).toString();

  return (
    <span className={`inline-block font-mono tracking-tight tabular-nums ${className}`}>
      {prefix}{formatted}{suffix}
    </span>
  );
};

export default AnimatedCounter;
