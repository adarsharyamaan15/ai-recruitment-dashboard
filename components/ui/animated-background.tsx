"use client";

import { motion } from "framer-motion";

interface AnimatedBackgroundProps {
  className?: string;
  color?: string;
  opacity?: number;
}

export function AnimatedBackground({ 
  className = "", 
  color = "currentColor", 
  opacity = 0.03 
}: AnimatedBackgroundProps) {
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {/* Horizontal Lines */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${color} 50%, transparent 100%)`,
          opacity,
          backgroundSize: '200% 1px',
          backgroundRepeat: 'repeat-y',
          backgroundPosition: '0 0'
        }}
        animate={{
          backgroundPosition: ['0 0', '200% 0']
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear"
        }}
      />
      
      {/* Vertical Lines */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(0deg, transparent 0%, ${color} 50%, transparent 100%)`,
          opacity,
          backgroundSize: '1px 200%',
          backgroundRepeat: 'repeat-x',
          backgroundPosition: '0 0'
        }}
        animate={{
          backgroundPosition: ['0 0', '0 200%']
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: "linear"
        }}
      />
      
      {/* Diagonal Lines */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(45deg, transparent 0%, ${color} 50%, transparent 100%)`,
          opacity: opacity * 0.5,
          backgroundSize: '100px 100px',
          backgroundRepeat: 'repeat',
          backgroundPosition: '0 0'
        }}
        animate={{
          backgroundPosition: ['0 0', '100px 100px']
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: "linear"
        }}
      />
      
      {/* Floating Dots */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full"
          style={{
            background: color,
            opacity: opacity * 2,
            left: `${20 + i * 15}%`,
            top: `${10 + i * 20}%`
          }}
          animate={{
            y: [0, -20, 0],
            opacity: [opacity * 2, opacity * 4, opacity * 2]
          }}
          transition={{
            duration: 4 + i * 0.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.3
          }}
        />
      ))}
    </div>
  );
}
