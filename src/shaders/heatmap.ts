/**
 * Heatmap Shaders for DFM Visualization
 *
 * These shaders visualize manufacturability analysis results:
 * - Wall thickness heatmap
 * - Feature size heatmap
 * - Issue highlighting
 */

import * as THREE from 'three'

// Wall thickness heatmap shader
export const WallThicknessShader = {
  uniforms: {
    minThickness: { value: 0.5 },
    warningThickness: { value: 1.5 },
    maxThickness: { value: 5.0 },
    opacity: { value: 0.9 },
  },

  vertexShader: `
    attribute float thickness;
    varying float vThickness;
    varying vec3 vNormal;
    varying vec3 vPosition;

    void main() {
      vThickness = thickness;
      vNormal = normalize(normalMatrix * normal);
      vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: `
    uniform float minThickness;
    uniform float warningThickness;
    uniform float maxThickness;
    uniform float opacity;

    varying float vThickness;
    varying vec3 vNormal;
    varying vec3 vPosition;

    vec3 heatmapColor(float t) {
      // Red (error) -> Yellow (warning) -> Green (ok)
      if (t < minThickness) {
        // Error zone - Red
        return vec3(1.0, 0.0, 0.0);
      } else if (t < warningThickness) {
        // Warning zone - interpolate Red to Yellow
        float blend = (t - minThickness) / (warningThickness - minThickness);
        return mix(vec3(1.0, 0.0, 0.0), vec3(1.0, 1.0, 0.0), blend);
      } else if (t < maxThickness) {
        // OK zone - interpolate Yellow to Green
        float blend = (t - warningThickness) / (maxThickness - warningThickness);
        return mix(vec3(1.0, 1.0, 0.0), vec3(0.0, 1.0, 0.0), blend);
      } else {
        // Above max - full Green
        return vec3(0.0, 1.0, 0.0);
      }
    }

    void main() {
      // Basic lighting
      vec3 lightDir = normalize(vec3(1.0, 1.0, 0.5));
      float lighting = max(dot(vNormal, lightDir), 0.0) * 0.5 + 0.5;

      // Get heatmap color
      vec3 color = heatmapColor(vThickness);

      // Apply lighting
      color = color * lighting;

      gl_FragColor = vec4(color, opacity);
    }
  `,
}

// X-ray/transparent shader
export const XRayShader = {
  uniforms: {
    opacity: { value: 0.3 },
    fresnelPower: { value: 2.0 },
  },

  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  fragmentShader: `
    uniform float opacity;
    uniform float fresnelPower;

    varying vec3 vNormal;
    varying vec3 vViewPosition;

    void main() {
      vec3 viewDir = normalize(vViewPosition);
      float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), fresnelPower);

      vec3 color = vec3(0.8, 0.8, 0.8);
      float alpha = opacity + fresnel * 0.5;

      gl_FragColor = vec4(color, alpha);
    }
  `,
}

// Issue highlight shader (pulsing effect)
export const IssueHighlightShader = {
  uniforms: {
    time: { value: 0 },
    issueColor: { value: new THREE.Color(1, 0, 0) },
    pulseSpeed: { value: 2.0 },
  },

  vertexShader: `
    varying vec3 vNormal;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: `
    uniform float time;
    uniform vec3 issueColor;
    uniform float pulseSpeed;

    varying vec3 vNormal;

    void main() {
      // Pulsing effect
      float pulse = sin(time * pulseSpeed) * 0.3 + 0.7;

      // Basic lighting
      vec3 lightDir = normalize(vec3(1.0, 1.0, 0.5));
      float lighting = max(dot(vNormal, lightDir), 0.0) * 0.4 + 0.6;

      vec3 color = issueColor * pulse * lighting;

      gl_FragColor = vec4(color, 1.0);
    }
  `,
}

// Create shader material for wall thickness visualization
export function createWallThicknessMaterial(
  minThickness: number,
  warningThickness: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      minThickness: { value: minThickness },
      warningThickness: { value: warningThickness },
      maxThickness: { value: warningThickness * 2 },
      opacity: { value: 0.9 },
    },
    vertexShader: WallThicknessShader.vertexShader,
    fragmentShader: WallThicknessShader.fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
  })
}

// Create x-ray material
export function createXRayMaterial(opacity: number = 0.3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      opacity: { value: opacity },
      fresnelPower: { value: 2.0 },
    },
    vertexShader: XRayShader.vertexShader,
    fragmentShader: XRayShader.fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
}

// Analysis overlay colors
export const ANALYSIS_COLORS = {
  error: new THREE.Color(0xff5252),      // Red
  warning: new THREE.Color(0xffb74d),    // Orange
  passed: new THREE.Color(0x00c853),     // Green
  thinWall: new THREE.Color(0xffffff),   // White/transparent
  intricateDetail: new THREE.Color(0x00c853), // Green
  manifoldEdge: new THREE.Color(0xff9800),    // Orange
  boundaryEdge: new THREE.Color(0xff5252),    // Red
  intersectingFace: new THREE.Color(0xff5252), // Red
}

// Edge highlight material for mesh integrity visualization
export function createEdgeHighlightMaterial(color: THREE.Color): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color: color,
    linewidth: 3,
    transparent: true,
    opacity: 0.8,
  })
}
