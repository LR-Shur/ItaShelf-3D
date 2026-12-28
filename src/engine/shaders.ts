// ============================================================================
// ItaShelf-3D Custom GLSL Shaders
// 1. 58mm Double-Flash Rainbow Holo Badge (4 Material Finish Filter modes + Tilt/Gyro)
// 2. Multi-Shape Physics Quicksand Particle Shader (Dust + 4-Pt Star + Hex Sequin)
// 3. Gold-Foil Shikishi / Holographic Polaroid / Acrylic Sheen Shader
// ============================================================================

export const HOLO_BADGE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

export const HOLO_BADGE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uSweep;
  uniform float uHoloStrength;
  uniform float uFinishMode; // 0: Double-Flash, 1: Crushed Glass, 2: Velvet Pearl, 3: Gilded Holo
  uniform float uImgAspect;
  uniform vec2 uTilt;
  uniform vec3 uAccent;
  uniform vec3 uLedColor;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  vec3 spectrum(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
  }

  // Aspect-preserving center-cover UV mapping so uploaded images never squash on circular badges
  vec2 coverUv(vec2 uv, float aspect) {
    vec2 p = uv - 0.5;
    if (aspect > 1.0) {
      p.x /= aspect;
    } else {
      p.y *= aspect;
    }
    return clamp(p + 0.5, 0.002, 0.998);
  }

  // Compact Voronoi cell lookup for "Crushed Glass Starlight" material filter
  vec3 voronoiShard(vec2 x) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    float minDist = 8.0;
    vec2 bestCell = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < minDist) {
          minDist = d;
          bestCell = n + g;
        }
      }
    }
    return vec3(sqrt(minDist), bestCell);
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered);
    if (dist > 0.504) discard;

    vec2 imgUv = coverUv(vUv, uImgAspect);
    vec4 tex = texture2D(uMap, imgUv);

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    // Subtle virtual tilt shift driven by mouse / phone gyroscope
    vec3 Vtilt = normalize(V + vec3(uTilt.x * 0.52, -uTilt.y * 0.52, 0.0));
    float ndotv = clamp(dot(N, Vtilt), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.25);
    vec3 R = reflect(-Vtilt, N);

    // Dynamic lighting aligned with tilt & cabinet LED mood
    vec3 L1 = normalize(vec3(1.8 + uTilt.x * 2.2, 2.8 - uTilt.y * 1.9, 3.6));
    vec3 L2 = normalize(vec3(-2.6 - uTilt.x * 1.4, -1.1 + uTilt.y * 1.5, 2.4));
    float spec1 = pow(max(dot(N, normalize(L1 + Vtilt)), 0.0), 76.0);
    float spec2 = pow(max(dot(N, normalize(L2 + Vtilt)), 0.0), 34.0) * 0.44;

    // Micro-glitter starlight flakes across badge surface
    vec2 gUv = vUv * 46.0;
    vec2 gId = floor(gUv);
    vec2 gF = fract(gUv) - 0.5;
    float rnd = hash21(gId);
    float rnd2 = hash21(gId + 23.17);
    vec3 flakeNormal = normalize(vec3((rnd - 0.5) * 1.5, (rnd2 - 0.5) * 1.5, 1.0));
    vec3 halfGlint = normalize(Vtilt + L1);
    float glintAlign = pow(max(dot(flakeNormal, halfGlint), 0.0), 28.0);
    float glintDot = smoothstep(0.34, 0.02, length(gF));
    float twinkle = 0.55 + 0.45 * sin(uTime * 3.4 + rnd * 31.0 + uSweep * 11.0);
    float sparkle = glintAlign * glintDot * twinkle * step(0.42, rnd);

    // Mode 0: Double-Flash Rainbow Diffraction Grating
    float angleA = dot(centered, vec2(0.84, 0.54)) * 14.0 + R.x * 6.4 + R.y * 3.8 + uTilt.x * 3.2 + uTime * 0.4 + uSweep * 8.0;
    float angleB = dot(centered, vec2(-0.56, 0.83)) * 17.0 - R.x * 4.8 + R.y * 6.5 - uTilt.y * 3.0 - uTime * 0.32 + uSweep * 5.2;
    float radial = dist * 20.0 - R.x * 3.4 + uTime * 0.65;

    vec3 rainbowA = spectrum(fract(angleA * 0.145));
    vec3 rainbowB = spectrum(fract(angleB * 0.125 + 0.28));
    float bandA = pow(0.5 + 0.5 * sin(angleA * 1.4), 3.1);
    float bandB = pow(0.5 + 0.5 * sin(angleB * 1.8), 3.8);
    float radFlash = pow(0.5 + 0.5 * sin(radial), 5.0) * 0.32;

    vec3 doubleFlashLight = rainbowA * bandA * 0.72 + rainbowB * bandB * 0.56 + spectrum(fract(rnd + R.x)) * radFlash;

    // Mode 1: Crushed Glass Starlight Voronoi Shards
    vec3 shard = voronoiShard(vUv * 12.5);
    vec2 cellSeed = hash22(shard.yz);
    vec3 shardN = normalize(N + vec3((cellSeed.x - 0.5) * 0.9, (cellSeed.y - 0.5) * 0.9, 0.0));
    float shardSpec = pow(max(dot(shardN, normalize(L1 + Vtilt)), 0.0), 18.0);
    float shardSpec2 = pow(max(dot(shardN, normalize(L2 + Vtilt)), 0.0), 14.0) * 0.7;
    float shardEdge = smoothstep(0.05, 0.0, abs(shard.x - 0.46));
    vec3 shardPrism = spectrum(fract(cellSeed.x * 1.7 + R.x * 0.75 + uTilt.x * 0.6 + uSweep));
    vec3 crushedGlassLight = shardPrism * (shardSpec * 1.15 + shardSpec2 * 0.85) + vec3(0.95, 0.98, 1.0) * shardEdge * 0.22;

    // Mode 2: Velvet Matte Pearl
    float satinSheen = pow(1.0 - abs(dot(N, Vtilt) - 0.45), 4.0) * 0.42;
    vec3 opal = mix(vec3(1.0, 0.94, 0.97), spectrum(fract(ndotv * 0.85 + uTilt.x * 0.25 + 0.15)), 0.45);
    vec3 velvetPearlLight = opal * (satinSheen + fresnel * 0.65);

    // Mode 3: Gilded 24K Holographic Foil
    float goldWave = pow(0.5 + 0.5 * sin(dot(centered, vec2(0.7, 0.7)) * 12.0 + R.x * 5.2 + uTilt.x * 3.8 + uSweep * 7.0), 2.8);
    vec3 goldTone = mix(vec3(1.0, 0.84, 0.42), vec3(1.0, 0.68, 0.76), 0.5 + 0.5 * sin(R.y * 4.0 + uTilt.y * 2.5));
    vec3 gildedHoloLight = goldTone * (goldWave * 0.92 + fresnel * 0.52) + rainbowA * bandB * 0.22;

    // Select active finish filter cleanly
    vec3 holoLight = doubleFlashLight;
    float sparkleScale = 1.25;
    float specScale = 1.0;
    if (uFinishMode > 0.5 && uFinishMode < 1.5) {
      holoLight = crushedGlassLight;
      sparkleScale = 1.65;
      specScale = 1.25;
    } else if (uFinishMode >= 1.5 && uFinishMode < 2.5) {
      holoLight = velvetPearlLight;
      sparkleScale = 0.42;
      specScale = 0.35;
    } else if (uFinishMode >= 2.5) {
      holoLight = gildedHoloLight;
      sparkleScale = 1.45;
      specScale = 1.1;
    }

    // Preserve center illustration clarity while maximizing rich holo shimmer toward dome rim
    float edgeWeight = smoothstep(0.1, 0.48, dist);
    float holoMask = mix(0.28, 0.76, edgeWeight) * uHoloStrength * (1.0 + uSweep * 0.85);
    vec3 sparkleCol = uFinishMode >= 2.5
      ? vec3(1.0, 0.92, 0.68)
      : mix(vec3(1.0, 0.98, 0.94), spectrum(fract(rnd + R.y * 0.85)), 0.68);

    // Diffuse lighting tinted subtly by vitrine LED mood
    vec3 litBase = tex.rgb * mix(vec3(0.92), uLedColor * 0.25 + vec3(0.84), 0.35) * (0.86 + 0.24 * max(dot(N, L1), 0.0));

    vec3 finalCol = litBase
      + holoLight * holoMask
      + sparkleCol * sparkle * sparkleScale * uHoloStrength * (1.0 + uSweep * 1.15)
      + vec3(1.0, 0.99, 0.97) * (spec1 * 0.72 + spec2 * 0.36) * specScale
      + mix(uAccent, uLedColor, 0.55) * fresnel * 0.42;

    // Crisp crimped dome bevel shadow right at badge rim
    float rimShade = smoothstep(0.502, 0.462, dist);
    finalCol *= mix(0.64, 1.0, rimShade);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`

// ============================================================================
// Multi-Shape Physics Quicksand Particle Shader (Dust + 4-Pt Star + Hex Sequin)
// ============================================================================
export const QUICKSAND_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aShape; // 0: fine dust, 1: 4-pt diamond star, 2: tumbling hex sequin

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSparkleBoost;
  uniform vec2 uTilt;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vShape;
  varying float vRot;

  void main() {
    vColor = aColor;
    vShape = aShape;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPos.z);

    float tiltWave = uTilt.x * 5.2 + uTilt.y * 4.4;
    float flash = pow(
      0.5 + 0.5 * sin(uTime * 4.6 + aPhase * 14.0 + position.x * 7.0 + position.y * 6.0 + tiltWave),
      2.6
    );
    vTwinkle = (0.42 + 0.58 * flash) * (1.0 + uSparkleBoost * 0.75);
    vRot = aPhase * 6.2831 + uTime * (0.9 + aShape * 0.55) + tiltWave * 0.4;

    float scaleFactor = aShape > 1.5 ? 1.38 : (aShape > 0.5 ? 1.18 : 0.92);
    gl_PointSize = clamp(
      aSize * scaleFactor * uPixelRatio * (23.0 / dist) * (0.85 + 0.36 * flash),
      1.8,
      26.0
    );
    gl_Position = projectionMatrix * mvPos;
  }
`

export const QUICKSAND_FRAG = /* glsl */ `
  uniform float uFinishMode;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vShape;
  varying float vRot;

  vec3 spectrum(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
  }

  float sdHexagon(vec2 p, float r) {
    const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
    p = abs(p);
    p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
    p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
    return length(p) * sign(p.y);
  }

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vRot);
    float s = sin(vRot);
    vec2 rp = mat2(c, -s, s, c) * p;

    float shape = 0.0;
    vec3 col = vColor;

    if (vShape < 0.5) {
      // Fine iridescent glitter dust
      float d = length(p);
      if (d > 0.48) discard;
      shape = smoothstep(0.48, 0.04, d);
    } else if (vShape < 1.5) {
      // Crisp 4-point diamond starlight flake
      float d = length(p);
      if (d > 0.5) discard;
      float star = max(
        exp(-abs(rp.x) * 15.0) * exp(-abs(rp.y) * 3.6),
        exp(-abs(rp.y) * 15.0) * exp(-abs(rp.x) * 3.6)
      );
      float core = smoothstep(0.32, 0.04, d);
      shape = clamp(core * 0.65 + star * 1.05, 0.0, 1.0);
    } else {
      // Translucent tumbling holographic hexagon sequin
      float hex = sdHexagon(rp, 0.36);
      if (hex > 0.03) discard;
      float fill = smoothstep(0.03, -0.04, hex);
      float rim = smoothstep(0.05, 0.0, abs(hex + 0.04));
      shape = fill * 0.72 + rim * 0.45;
      col = mix(col, spectrum(fract(vRot * 0.25 + rp.x * 1.4)), 0.48);
    }

    // Subtle material filter tinting
    if (uFinishMode >= 2.5) {
      col = mix(col, vec3(1.0, 0.88, 0.56), 0.35);
    } else if (uFinishMode >= 1.5 && uFinishMode < 2.5) {
      col = mix(col, vec3(1.0, 0.94, 0.97), 0.32);
    }

    vec3 finalCol = mix(col, vec3(1.0, 0.99, 0.96), smoothstep(0.58, 1.0, shape) * 0.62);
    float alpha = shape * clamp(vTwinkle, 0.3, 1.0);
    gl_FragColor = vec4(finalCol * (1.06 + vTwinkle * 0.42), alpha);
  }
`

// ============================================================================
// Foil / Polaroid / Acrylic Art Sheen Shader (Tilt-Reactive Gilded & Holo Glaze)
// ============================================================================
export const FOIL_ART_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

export const FOIL_ART_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uSweep;
  uniform float uFinishMode;
  uniform float uFoilAmount; // 0.25 for standee, 0.55 for gilded shikishi, 0.68 for clear polaroid
  uniform float uAlphaCutoff;
  uniform float uOpacity;
  uniform float uImgAspect;
  uniform float uPlaneAspect;
  uniform vec2 uTilt;
  uniform vec3 uAccent;
  uniform vec3 uLedColor;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  vec3 spectrum(float t) {
    return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
  }

  vec2 fitCoverUv(vec2 uv, float imgA, float planeA) {
    vec2 p = uv - 0.5;
    float rel = imgA / max(0.01, planeA);
    if (rel > 1.0) {
      p.x /= rel;
    } else {
      p.y *= rel;
    }
    return p + 0.5;
  }

  void main() {
    vec2 sampleUv = clamp(fitCoverUv(vUv, uImgAspect, uPlaneAspect), 0.002, 0.998);
    vec4 tex = texture2D(uMap, sampleUv);
    if (tex.a < uAlphaCutoff) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 Vtilt = normalize(V + vec3(uTilt.x * 0.45, -uTilt.y * 0.45, 0.0));
    vec3 R = reflect(-Vtilt, N);

    float ndotv = clamp(dot(N, Vtilt), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.4);

    // Sweeping diagonal metallic foil band
    float diag = dot(vUv - 0.5, vec2(0.76, 0.65)) * 6.5 + R.x * 3.8 + uTilt.x * 2.6 + uSweep * 6.0;
    float glossBand = pow(max(0.0, cos(diag)), 10.0);

    vec3 foilTint = vec3(1.0, 0.89, 0.58);
    if (uFinishMode < 0.5) {
      foilTint = mix(vec3(1.0, 0.92, 0.72), spectrum(fract(diag * 0.16 + 0.2)), 0.62);
    } else if (uFinishMode < 1.5) {
      foilTint = mix(vec3(0.92, 0.97, 1.0), spectrum(fract(diag * 0.22 + R.y)), 0.52);
    } else if (uFinishMode < 2.5) {
      foilTint = mix(vec3(1.0, 0.95, 0.97), uAccent, 0.35);
    } else {
      foilTint = vec3(1.0, 0.85, 0.44);
    }

    vec3 L = normalize(vec3(1.5 + uTilt.x * 2.0, 2.5 - uTilt.y * 1.5, 3.8));
    float diff = 0.88 + 0.18 * max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, normalize(L + Vtilt)), 0.0), 48.0);

    vec3 col = tex.rgb * diff * mix(vec3(1.0), uLedColor * 0.22 + vec3(0.86), 0.28)
      + foilTint * glossBand * uFoilAmount * (0.42 + uSweep * 0.75)
      + vec3(1.0, 0.98, 0.94) * spec * 0.35 * uFoilAmount
      + mix(uAccent, foilTint, 0.5) * fresnel * 0.28 * uFoilAmount;

    gl_FragColor = vec4(col, tex.a * uOpacity);
  }
`
