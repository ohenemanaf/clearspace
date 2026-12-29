import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

export default function SpotlightCard({
  children,
  className = "",
  style = {},
  spotlightColor,
  borderColor,
  ...rest
}) {
  const ref = useRef(null);
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const opacity = useMotionValue(0);

  const handleMove = (e) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
    opacity.set(1);
  };

  const handleLeave = () => {
    opacity.set(0);
  };

  const glow = spotlightColor || "var(--spotlight-surface)";
  const ring = borderColor || "var(--spotlight-border)";

  const surfaceBg = useMotionTemplate`radial-gradient(460px circle at ${mouseX}px ${mouseY}px, ${glow}, transparent 68%)`;
  const borderBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, ${ring}, transparent 70%)`;

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`group relative overflow-hidden rounded-[26px] border backdrop-blur-2xl ${className}`}
      style={{
        background: "var(--bg-surface)",
        borderColor: "var(--border)",
        boxShadow: "var(--shadow-card)",
        ...style,
      }}
      {...rest}
    >
      {/* Machined top catchlight */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, var(--border-specular) 32%, var(--border-specular) 68%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      {/* Pointer-tracked surface light */}
      <motion.div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ background: surfaceBg, opacity }}
        aria-hidden="true"
      />

      {/* Pointer-tracked border highlight masked to 1px ring */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-[26px] p-px transition-opacity duration-300"
        style={{
          background: borderBg,
          opacity,
          WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
