// Physically based depth of field (thin-lens circle of confusion) + exposure + ACES + vignette/grain.
import * as THREE from 'three';

export function createDofMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      near: { value: 0.02 },
      far: { value: 200 },
      focusDist: { value: 3 },
      focalLen: { value: 50 },
      fStop: { value: 2.8 },
      sensorH: { value: 14 },
      resolution: { value: new THREE.Vector2(1, 1) },
      exposure: { value: 1 },
      maxBlur: { value: 14 },
      time: { value: 0 },
      dofEnabled: { value: 1 },
    },
    vertexShader: /* glsl */ `
      out vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv;
      out vec4 outColor;
      uniform sampler2D tColor;
      uniform sampler2D tDepth;
      uniform float near, far, focusDist, focalLen, fStop, sensorH, exposure, maxBlur, time, dofEnabled;
      uniform vec2 resolution;
      const float GOLDEN = 2.39996323;

      float viewDist(vec2 uv) {
        float d = texture(tDepth, uv).x;
        return (near * far) / ((far - near) * d - far) * -1.0;
      }
      // circle of confusion in pixels for an object at distance s (metres)
      float coc(float s) {
        float f = focalLen;            // mm
        float S1 = max(focusDist * 1000.0, f + 1.0);
        float S2 = s * 1000.0;
        float A = f / fStop;           // aperture diameter (mm)
        float c = A * f * abs(S2 - S1) / (S2 * (S1 - f)); // mm on sensor
        return min(c / sensorH * resolution.y, maxBlur);
      }
      vec3 aces(vec3 x) {
        // ACES fitted (same curve family three.js uses)
        mat3 m1 = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        mat3 m2 = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        x *= 1.0 / 0.6;
        x = m1 * x;
        vec3 a = x * (x + 0.0245786) - 0.000090537;
        vec3 b = x * (0.983729 * x + 0.4329510) + 0.238081;
        x = a / b;
        x = m2 * x;
        return clamp(x, 0.0, 1.0);
      }
      vec3 toSRGB(vec3 c) {
        return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }

      void main() {
        vec2 px = 1.0 / resolution;
        float cd = viewDist(vUv);
        float cs = coc(cd);
        vec3 col = texture(tColor, vUv).rgb;
        if (dofEnabled > 0.5) {
          float tot = 1.0;
          float radius = 0.6;
          for (int i = 0; i < 160; i++) {
            if (radius >= maxBlur) break;
            float ang = float(i) * GOLDEN;
            vec2 tc = vUv + vec2(cos(ang), sin(ang)) * px * radius;
            vec3 sc = texture(tColor, tc).rgb;
            float sd = viewDist(tc);
            float ss = coc(sd);
            if (sd > cd) ss = clamp(ss, 0.0, cs * 2.0);
            float m = smoothstep(radius - 0.5, radius + 0.5, ss);
            col += mix(col / tot, sc, m);
            tot += 1.0;
            radius += 0.85 / radius;
          }
          col /= tot;
        }
        col *= exposure;
        col = aces(col);
        // vignette
        vec2 q = vUv - 0.5;
        col *= 1.0 - dot(q, q) * 0.55;
        col = toSRGB(col);
        // film grain
        col += (hash(vUv * resolution) - 0.5) * 0.025;
        outColor = vec4(col, 1.0);
      }
    `,
  });
}
