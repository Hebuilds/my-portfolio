import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "../lib/motion";
import { companionBus } from "../lib/companionBus";
import { SITE } from "../data/site";

/**
 * The instrument's centerpiece: a radial dial of 60 marks rotating endlessly,
 * digital local time in the middle. Project changes on the stage kick the dial.
 */
export function NClock() {
  const ringRef = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState({ h: "--", m: "--", s: "--" });
  const [minuteNow, setMinuteNow] = useState(-1);

  // digital time, ticking each second
  useEffect(() => {
    const tick = () => {
      const parts = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
        timeZone: SITE.timezone,
      }).formatToParts(new Date());
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "--";
      setTime({ h: get("hour"), m: get("minute"), s: get("second") });
      setMinuteNow(Number(get("minute")));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  // endless rotation + impulse kicks from the stage
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ring = ringRef.current;
    if (!ring) return;
    let angle = 0;
    let impulse = 0;
    let raf = 0;
    let last = performance.now();
    const off = companionBus.on((e) => {
      if (e.type === "project") impulse += 14;
      if (e.type === "send") impulse += 40;
    });
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      angle += (2.2 + impulse) * dt; // base 2.2°/s
      impulse *= Math.pow(0.08, dt); // settle fast
      ring.style.transform = `rotate(${angle}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      off();
    };
  }, []);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[340px]" aria-hidden="true">
      <div ref={ringRef} className="absolute inset-0 will-change-transform">
        {Array.from({ length: 60 }, (_, i) => {
          const isNum = i % 5 === 0;
          const isNow = i === minuteNow;
          const a = (i * 6 * Math.PI) / 180;
          const x = 50 + 46 * Math.sin(a);
          const y = 50 - 46 * Math.cos(a);
          return (
            <div
              key={i}
              className="absolute"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: `translate(-50%,-50%) rotate(${i * 6}deg)`,
              }}
            >
              {isNum ? (
                <span className={`t-num block ${isNow ? "font-bold text-lime" : "text-ink/55"}`}>
                  {String(i).padStart(2, "0")}
                </span>
              ) : (
                <span className={`block h-[7px] ${isNow ? "w-[3px] bg-lime" : "w-px bg-ink/25"}`} />
              )}
            </div>
          );
        })}
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex items-baseline text-ink" style={{ fontSize: "clamp(40px,4.6vw,64px)", fontWeight: 500, letterSpacing: "-0.03em" }}>
          <span>{time.h}</span>
          <span className="clock-colon mx-1">:</span>
          <span>{time.m}</span>
        </div>
        <div className="t-num mt-1 text-ash">
          {time.s} — {SITE.city}
        </div>
      </div>
    </div>
  );
}
