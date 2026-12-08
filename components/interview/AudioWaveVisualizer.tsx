"use client";

import { useEffect, useRef, useMemo } from 'react';
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  PlaneGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
  Vector2,
  Clock
} from 'three';

const vertexShader = `
precision highp float;

void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
precision highp float;

uniform float iTime;
uniform vec3  iResolution;
uniform float animationSpeed;
uniform float audioLevel;
uniform float pulseIntensity;

uniform bool enableTop;
uniform bool enableMiddle;
uniform bool enableBottom;

uniform int topLineCount;
uniform int middleLineCount;
uniform int bottomLineCount;

uniform float topLineDistance;
uniform float middleLineDistance;
uniform float bottomLineDistance;

uniform vec3 topWavePosition;
uniform vec3 middleWavePosition;
uniform vec3 bottomWavePosition;

uniform vec3 lineGradient[8];
uniform int lineGradientCount;

uniform float glowIntensity;

mat2 rotate(float r) {
  return mat2(cos(r), sin(r), -sin(r), cos(r));
}

vec3 getLineColor(float t) {
  if (lineGradientCount <= 0) {
    return vec3(1.0);
  }

  vec3 gradientColor;
  
  if (lineGradientCount == 1) {
    gradientColor = lineGradient[0];
  } else {
    float clampedT = clamp(t, 0.0, 0.9999);
    float scaled = clampedT * float(lineGradientCount - 1);
    int idx = int(floor(scaled));
    float f = fract(scaled);
    int idx2 = min(idx + 1, lineGradientCount - 1);

    vec3 c1 = lineGradient[idx];
    vec3 c2 = lineGradient[idx2];
    
    gradientColor = mix(c1, c2, f);
  }
  
  // Apply glow and audio reactivity
  float glow = glowIntensity * (1.0 + audioLevel * 0.5);
  return gradientColor * glow;
}

float wave(vec2 uv, float offset, float audioMod) {
  float time = iTime * animationSpeed;
  
  // Audio-reactive amplitude
  float baseAmp = sin(offset + time * 0.2) * 0.3;
  float audioAmp = audioLevel * pulseIntensity * sin(time * 8.0 + offset * 2.0);
  float amp = baseAmp + audioAmp;
  
  float x_offset = offset;
  float x_movement = time * 0.15;
  
  // Add frequency variation based on audio
  float freq = 1.0 + audioLevel * 2.0;
  float y = sin((uv.x * freq) + x_offset + x_movement) * amp;
  
  // Add secondary wave for complexity
  y += sin((uv.x * freq * 1.5) + x_offset * 1.3 + x_movement * 0.8) * amp * 0.3;
  
  float m = uv.y - y;
  
  // Thicker, more glowing lines when audio is active
  float thickness = 0.02 + audioLevel * 0.015;
  return thickness / max(abs(m) + 0.01, 1e-3) + 0.01;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 baseUv = (2.0 * fragCoord - iResolution.xy) / iResolution.y;
  baseUv.y *= -1.0;

  vec3 col = vec3(0.0);
  
  // Subtle background glow based on audio
  float bgGlow = audioLevel * 0.05;
  vec3 bgColor = lineGradientCount > 0 ? lineGradient[0] * bgGlow : vec3(0.0);
  col += bgColor;

  if (enableBottom) {
    for (int i = 0; i < bottomLineCount; ++i) {
      float fi = float(i);
      float t = fi / max(float(bottomLineCount - 1), 1.0);
      vec3 lineCol = getLineColor(t);
      
      float angle = bottomWavePosition.z * log(length(baseUv) + 1.0);
      vec2 ruv = baseUv * rotate(angle);
      col += lineCol * wave(
        ruv + vec2(bottomLineDistance * fi + bottomWavePosition.x, bottomWavePosition.y),
        1.5 + 0.2 * fi,
        audioLevel
      ) * 0.25;
    }
  }

  if (enableMiddle) {
    for (int i = 0; i < middleLineCount; ++i) {
      float fi = float(i);
      float t = fi / max(float(middleLineCount - 1), 1.0);
      vec3 lineCol = getLineColor(t);
      
      float angle = middleWavePosition.z * log(length(baseUv) + 1.0);
      vec2 ruv = baseUv * rotate(angle);
      col += lineCol * wave(
        ruv + vec2(middleLineDistance * fi + middleWavePosition.x, middleWavePosition.y),
        2.0 + 0.15 * fi,
        audioLevel
      );
    }
  }

  if (enableTop) {
    for (int i = 0; i < topLineCount; ++i) {
      float fi = float(i);
      float t = fi / max(float(topLineCount - 1), 1.0);
      vec3 lineCol = getLineColor(t);
      
      float angle = topWavePosition.z * log(length(baseUv) + 1.0);
      vec2 ruv = baseUv * rotate(angle);
      ruv.x *= -1.0;
      col += lineCol * wave(
        ruv + vec2(topLineDistance * fi + topWavePosition.x, topWavePosition.y),
        1.0 + 0.2 * fi,
        audioLevel
      ) * 0.15;
    }
  }

  // Add vignette for premium feel
  float vignette = 1.0 - length(baseUv) * 0.3;
  col *= vignette;

  fragColor = vec4(col, 1.0);
}

void main() {
  vec4 color = vec4(0.0);
  mainImage(color, gl_FragCoord.xy);
  gl_FragColor = color;
}
`;

const MAX_GRADIENT_STOPS = 8;

function hexToVec3(hex: string): InstanceType<typeof Vector3> {
  let value = hex.trim();
  if (value.startsWith('#')) value = value.slice(1);

  let r = 255, g = 255, b = 255;

  if (value.length === 3) {
    r = parseInt(value[0] + value[0], 16);
    g = parseInt(value[1] + value[1], 16);
    b = parseInt(value[2] + value[2], 16);
  } else if (value.length === 6) {
    r = parseInt(value.slice(0, 2), 16);
    g = parseInt(value.slice(2, 4), 16);
    b = parseInt(value.slice(4, 6), 16);
  }

  return new Vector3(r / 255, g / 255, b / 255);
}

export type VisualizerState = 'idle' | 'speaking' | 'listening';

interface AudioWaveVisualizerProps {
  state: VisualizerState;
  audioLevel?: number; // 0-1, amplitude of audio
  className?: string;
}

// Color schemes for different states
const COLOR_SCHEMES = {
  idle: ['#4338ca', '#6366f1', '#818cf8', '#a5b4fc'], // Indigo (subtle)
  speaking: ['#1d4ed8', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'], // Blue (bot speaking)
  listening: ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'], // Emerald (user speaking)
};

export default function AudioWaveVisualizer({
  state = 'idle',
  audioLevel = 0,
  className = '',
}: AudioWaveVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const uniformsRef = useRef<Record<string, { value: unknown }> | null>(null);
  const rendererRef = useRef<InstanceType<typeof WebGLRenderer> | null>(null);
  const rafRef = useRef<number>(0);

  // Smooth audio level transitions
  const targetAudioRef = useRef(0);
  const currentAudioRef = useRef(0);

  // Get current color scheme
  const colorScheme = useMemo(() => COLOR_SCHEMES[state], [state]);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    camera.position.z = 1;

    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const uniforms: Record<string, { value: unknown }> = {
      iTime: { value: 0 },
      iResolution: { value: new Vector3(1, 1, 1) },
      animationSpeed: { value: 1.0 },
      audioLevel: { value: 0 },
      pulseIntensity: { value: 0.8 },
      glowIntensity: { value: 0.6 },

      enableTop: { value: true },
      enableMiddle: { value: true },
      enableBottom: { value: true },

      topLineCount: { value: 5 },
      middleLineCount: { value: 6 },
      bottomLineCount: { value: 4 },

      topLineDistance: { value: 0.08 },
      middleLineDistance: { value: 0.06 },
      bottomLineDistance: { value: 0.1 },

      topWavePosition: { value: new Vector3(8.0, 0.4, -0.3) },
      middleWavePosition: { value: new Vector3(4.0, 0.0, 0.15) },
      bottomWavePosition: { value: new Vector3(2.0, -0.5, 0.3) },

      lineGradient: {
        value: Array.from({ length: MAX_GRADIENT_STOPS }, () => new Vector3(1, 1, 1))
      },
      lineGradientCount: { value: 0 }
    };

    uniformsRef.current = uniforms;

    // Initial colors will be set by the color update effect

    const material = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    const geometry = new PlaneGeometry(2, 2);
    const mesh = new Mesh(geometry, material);
    scene.add(mesh);

    const clock = new Clock();

    const setSize = () => {
      const el = containerRef.current;
      if (!el) return;
      const width = el.clientWidth || 1;
      const height = el.clientHeight || 1;

      renderer.setSize(width, height, false);
      const canvasWidth = renderer.domElement.width;
      const canvasHeight = renderer.domElement.height;
      uniforms.iResolution.value = new Vector3(canvasWidth, canvasHeight, 1);
    };

    setSize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(setSize) : null;
    if (ro && containerRef.current) {
      ro.observe(containerRef.current);
    }

    const renderLoop = () => {
      uniforms.iTime.value = clock.getElapsedTime();

      // Smooth audio level interpolation
      currentAudioRef.current += (targetAudioRef.current - currentAudioRef.current) * 0.15;
      uniforms.audioLevel.value = currentAudioRef.current;

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(renderLoop);
    };
    renderLoop();

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (ro) ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update colors when state changes
  useEffect(() => {
    if (!uniformsRef.current) return;

    const uniforms = uniformsRef.current;
    const stops = colorScheme.slice(0, MAX_GRADIENT_STOPS);
    uniforms.lineGradientCount.value = stops.length;
    
    stops.forEach((hex, i) => {
      const color = hexToVec3(hex);
      (uniforms.lineGradient.value as InstanceType<typeof Vector3>[])[i].set(color.x, color.y, color.z);
    });

    // Adjust animation parameters based on state
    switch (state) {
      case 'speaking':
        uniforms.animationSpeed.value = 1.2;
        uniforms.pulseIntensity.value = 1.0;
        uniforms.glowIntensity.value = 0.8;
        break;
      case 'listening':
        uniforms.animationSpeed.value = 1.0;
        uniforms.pulseIntensity.value = 1.2;
        uniforms.glowIntensity.value = 0.7;
        break;
      default:
        uniforms.animationSpeed.value = 0.6;
        uniforms.pulseIntensity.value = 0.3;
        uniforms.glowIntensity.value = 0.5;
    }
  }, [state, colorScheme]);

  // Update audio level
  useEffect(() => {
    targetAudioRef.current = Math.min(1, Math.max(0, audioLevel));
  }, [audioLevel]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full overflow-hidden ${className}`}
      style={{ background: 'transparent' }}
    />
  );
}

