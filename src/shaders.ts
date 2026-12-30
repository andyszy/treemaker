// From OpenCities, engine/shaders.ts and engine/explore/leaves.ts. Copyright (c) 2026 William Zhu and OpenCities contributors, MIT.
// Wind, tone, surface slopes and transitions adapted from Jetpack City, flora/skin.ts and index.ts. Copyright (c) 2026 dannomayernotabot, MIT. See CREDITS.md.

const tree = /* glsl */ `
  attribute vec4 aTree;
  attribute float aLeaf;
  attribute vec3 aGround; // the ground's height there, and its slope east and south
  float shapeOf() { return floor(aTree.z / 100.0); }
  // The same seed picks a ponderosa, cedar, fir or young fir in every draw.
  float coniferForm() {
    if (shapeOf() != 2.0) return -1.0;
    return floor(fract(aTree.w * 19.0) * 4.0);
  }
  // Move a whole whorl by its attachment, not each needle by its height.
  vec3 whorl(vec3 p, float root, float form) {
    float t = clamp((root - 0.12) / 0.88, 0.0, 1.0);
    float lift = (fract(aTree.w * 31.3) - 0.5) * 0.08;
    if (form == 0.0) {
      lift += 0.30 + 0.31 * t;
      p.xz *= 0.79 + t * (1.85 + 0.6 * t);
    } else if (form == 1.0) {
      lift += 0.025;
      p.xz *= 0.77 + 0.12 * t;
    } else if (form == 2.0) {
      lift += 0.12;
    } else {
      lift = -0.087 + 0.32 * lift;
      p.xz *= 1.11 - 0.16 * t;
    }
    p.y = clamp(p.y + lift * (1.0 - root), 0.01, 1.0);
    return p;
  }
  vec3 shaped(vec3 p) {
    float shape = shapeOf(), up = clamp((p.y - 0.25) / 0.74, 0.02, 1.0);
    // A named cone in a mixed street shares the distant round mesh. The usual
    // conifer already has its own much smaller mesh and needs no conversion.
    if (shape == 2.0) {
      if (aLeaf < 0.5) return vec3(p.x * 0.72, p.y * 1.25, p.z * 0.72);
      return vec3(p.x, 0.1 + 0.9 * up, p.z) * vec2(min(0.95, 0.27 * sqrt((1.0 - up) / up)), 1.0).xyx;
    }
    if (shape < 1.5 || p.y < 0.24) return p;
    if (shape < 3.5) return vec3(p.x * 0.72, 0.86 + (p.y - 0.62) * 0.3, p.z * 0.72);
    if (shape < 4.5) return vec3(p.x * 0.3, 0.06 + 0.94 * up, p.z * 0.3);
    if (shape < 5.5) return vec3(p.x * 0.64, 0.26 + 0.74 * up, p.z * 0.64);
    if (shape < 6.5) return vec3(p.x * 1.12, 0.38 + 0.62 * up, p.z * 1.12);
    if (shape < 7.5) return vec3(p.x * 0.78, 0.17 + 0.83 * up, p.z * 0.78);
    if (shape < 8.5) return vec3(p.x * 1.3, 0.6 + 0.4 * up, p.z * 1.3);
    if (shape < 9.5) return vec3(p.x * 0.85, 0.54 + 0.46 * up, p.z * 0.85);
    if (shape < 10.5) return vec3(p.x, 0.26 + 0.73 * up, p.z);
    if (shape > 16.5) {
      if (shape < 17.5) return vec3(p.x * 1.02, 0.2 + 0.8 * up, p.z * 1.02);
      if (shape < 18.5) return vec3(p.x * 1.1, 0.4 + 0.6 * up, p.z * 1.1);
      if (shape < 19.5) return vec3(p.x * 1.12, 0.28 + 0.71 * up, p.z * 1.12);
      if (shape < 20.5) return vec3(p.x * 0.95, 0.25 + 0.74 * up, p.z * 0.95);
      if (shape < 21.5) return vec3(p.x * 1.08, 0.45 + 0.54 * up, p.z * 1.08);
      if (shape < 23.5) return vec3(p.x * 1.3, 0.6 + 0.4 * up, p.z * 1.3);
      return vec3(p.x * 2.38, 0.23 + 0.77 * up * up, p.z * 2.38);
    }
    if (shape > 14.5) return vec3(p.x * 1.35, 0.44 + 0.46 * up, p.z * 1.35);
    if (aLeaf < 0.5) return vec3(p.x, shape < 11.5 ? 0.74 : shape < 12.5 ? 0.91 : 0.6, p.z);
    if (shape < 11.5) return vec3(p.x * 2.65, 0.58 + 0.42 * up * up, p.z * 2.65);
    if (shape < 12.5) return vec3(p.x * 1.12, 0.76 + 0.24 * up * up, p.z * 1.12);
    if (shape < 13.5) return vec3(p.x * 2.0, 0.26 + 0.74 * up, p.z * 2.0);
    return vec3(p.x * 2.38, 0.23 + 0.77 * up * up, p.z * 2.38);
  }
  // No two round trees grow alike, and most have no known species. Each gets its own width, and more of its crown low like an egg or high like a vase.
  vec3 habit(vec3 p) {
    if (shapeOf() > 1.5 || coniferForm() >= 0.0) return p;
    // The foot of the trunk stays as wide as things.ts takes it to be.
    p.xz *= mix(1.0, mix(0.74, 1.26, fract(aTree.w * 23.7)) * (1.0 + mix(-1.0, 1.0, fract(aTree.w * 57.1)) * (p.y - 0.62)), smoothstep(0.1, 0.3, p.y));
    return p;
  }
  vec3 stand(vec3 p, out mat2 turn) {
    float a = aTree.w * 43.0, wide = 0.85 + 0.4 * fract(aTree.w * 17.3);
    p = habit(p);
    turn = mat2(cos(a), sin(a), -sin(a), cos(a));
    if (coniferForm() >= 0.0) p.x += (fract(aTree.w * 7.1) - 0.5) * 0.09 * p.y;
    p.xz = turn * p.xz * wide;
    if (shapeOf() == 13.0 && p.y < 0.01) p.y += dot(aGround.yz, p.xz);
    // The shrubs of dry hills have no trunk to see, and lie along the slope.
    if (shapeOf() == 24.0) p.y += 0.7 * dot(aGround.yz, p.xz) - 0.24;
    return p * (aTree.z - 100.0 * shapeOf()) + vec3(aTree.x, aGround.x, aTree.y);
  }
`;


/** LEVEL is 0, 1 or 2 for the leafy trees, 3 for the plain one and 4 for the crown that every distant tree shares.
 * Neighboring levels fade into each other: each pixel has a fixed number, and each level draws the ones in its own band. */
const top = /* glsl */ `
  ${tree}
  uniform vec4 uRings;
  uniform vec3 uEye;
  flat varying float vForm;
  flat varying vec2 vBand;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying float vLeaf; varying float vUp; varying float vSeed; varying float vShape;
  float within(float r) { return r <= 0.0 ? 0.0 : 1.0 - smoothstep(r - min(14.0, r * 0.22), r, distance(uEye, vec3(aTree.x, aGround.x, aTree.y))); }
  #ifdef SHADOW
  uniform vec3 uSun;
  #endif
  void plant(vec3 p, vec3 offset, vec3 direction, float leaf) {
    mat2 turn;
    vPos = stand(p, turn) + vec3(turn * offset.xz, offset.y).xzy;
    vNormal2 = direction; vNormal2.xz = turn * direction.xz;
    // Shrubs get the light of the slope they lie on, or they would stand out like dots.
    if (shapeOf() == 24.0) vNormal2 += 1.5 * (normalize(vec3(-aGround.y, 1.0, -aGround.z)) - vec3(0.0, 1.0, 0.0));
    vLeaf = leaf; vUp = p.y; vShape = shapeOf(); vSeed = fract(aTree.w * 91.7); vForm = coniferForm();
    vBand = vec2(LEVEL == 0 ? 0.0 : LEVEL == 1 ? within(uRings.x) : LEVEL == 2 ? within(uRings.y) : LEVEL == 3 ? within(uRings.z) : within(uRings.w),
      LEVEL == 0 ? within(uRings.x) : LEVEL == 1 ? within(uRings.y) : LEVEL == 2 ? within(uRings.z) : LEVEL == 3 ? within(uRings.w) : 1.0);
    vec3 at = vPos;
    #ifdef SHADOW
    // Slide along the sunlight until it meets the slope.
    vec2 ray = uSun.xz / uSun.y, off = at.xz - aTree.xy;
    at.xz -= ray * max(0.0, at.y - aGround.x - dot(aGround.yz, off)) / max(0.3, 1.0 - dot(aGround.yz, ray));
    at.y = aGround.x + dot(aGround.yz, at.xz - aTree.xy) + 0.03;
    #endif
    vec4 mv = modelViewMatrix * vec4(at, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
    if (vBand.y <= vBand.x) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const plainVertex = /* glsl */ `
  ${top}
  varying float vSpray;
  void main() {
    vec3 p = LEVEL == 4 ? shaped(position) : position;
    float form = coniferForm();
    vSpray = 0.0;
    if (form >= 0.0 && aLeaf > 0.5) {
      vSpray = smoothstep(0.16, 0.27, length(p.xz) / max(0.14, 1.0 - p.y));
      p = whorl(p, p.y, form);
    }
    plant(p, vec3(0.0), normal, aLeaf);
  }
`;

export const leafyVertex = /* glsl */ `
  ${top}
  attribute vec4 aBough;
  attribute vec3 aOffset;
  uniform float uWind;
  varying vec2 vTwig;
  varying vec4 vBough;
  vec3 sway(vec3 p, float t) {
    float gust = 0.55 + 0.45 * sin(t * 0.37 + dot(aTree.xy, vec2(0.021, 0.013)));
    float k = aTree.w * 6.283, b = vBough.z * 6.283, high = max(p.y, 0.0) * (aTree.z - 100.0 * shapeOf());
    vec2 trunk = vec2(sin(t * 0.83 + k + aTree.x * 0.02), cos(t * 0.67 + k * 1.7)) * high * min(high, 18.0) * 0.00034 * gust;
    float bough = (sin(t * 1.7 + b + k) + 0.5 * sin(t * 2.9 + b * 2.3)) * vBough.y * gust;
    float flutter = sin(t * 7.3 + b * 5.0 + dot(p, vec3(37.2, 27.6, 44.4))) * vBough.y * float(vBough.w < 0.0) * vBough.x * gust * gust;
    flutter *= LEVEL == 0 ? 1.0 : LEVEL == 1 ? 0.45 : 0.15;
    return vec3(trunk.x + bough * 0.035, bough * 0.055 + flutter * 0.012, trunk.y + bough * 0.03 + flutter * 0.012);
  }
  void main() {
    vTwig = uv; vBough = aBough;
    vec3 p = position + aOffset, n = normal;
    float form = coniferForm();
    if (form >= 0.0) {
      bool spray = vBough.w < 0.0;
      float root = spray ? -1.0 - vBough.w : vBough.x;
      if (root > 0.0) {
        float reach = length(p.xz);
        if (form == 0.0) {
          // Upturned limbs with the long tufts gathered at the outer ends.
          p.y = mix(root, p.y, 0.72) + 1.15 * reach * reach;
          p.xz *= 0.88;
          if (spray) {
            float u = (fract(vTwig.x * 4.0) - 0.0625) / 0.875;
            p.xz += normalize(n.xz) * (1.0 - u) * (1.0 - root) * 0.066;
            if (vTwig.y > 0.75) vTwig.x += 0.5;
            n = normalize(n - vec3(0.0, 0.14, 0.0));
          }
        } else if (form == 1.0) {
          p.y -= reach * 0.22;
          if (spray) {
            p.xz *= 0.93 + 0.18 * root;
            if (vTwig.y < 0.75) vTwig = (vec2(1.0, 3.0) + fract(vTwig * 4.0)) * 0.25;
            vBough.x *= 1.02;
          }
        } else if (form == 2.0) p.xz *= 1.04;
        p = whorl(p, root, form);
      }
      if (!spray && form == 1.0) { vBough.w = 1.0; vTwig.y *= 0.5; }
    }
    // The underside of a broad skirt fills the view up close, not from across the street.
    float shape = shapeOf();
    if (vBough.w < 0.0 && (shape == 11.0 || shape == 13.0 || shape == 14.0 || shape == 24.0)) {
      float street = smoothstep(15.0, 42.0, distance(cameraPosition, vec3(aTree.x, aGround.x, aTree.y)));
      #if LEVEL > 0
      n.y -= (1.0 - street) * 0.29;
      #else
      n.y += street * (shape == 11.0 ? 0.2 : 0.32);
      #endif
      n = normalize(n);
    }
    plant(p, uWind > 0.0 ? sway(p, uWind) : vec3(0.0), n, float(vBough.w < 0.0));
  }
`;

const foliage = /* glsl */ `
  float leafShade(float clump, float close) { return 1.0 + close * (clump - 0.5) * 0.75; }
  vec3 leafSnow(vec3 c, float up, float clump) {
    return mix(c, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(-0.1, 0.6, up + (clump - 0.5) * 0.6) * 0.85);
  }
`;

const treeLight = /* glsl */ `
  flat varying float vForm;
  flat varying vec2 vBand;
  float treeGrain() { return fract(52.982 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
  uniform vec3 uSun, uBeam, uShade; uniform float uStorm, uBloom, uSnow;
  #ifdef TWIGS
  float flowering = 0.0; // how much of this spray is in flower, which leaves.ts sets first
  #endif
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying float vLeaf; varying float vUp; varying float vSeed; varying float vShape;
  #ifndef TWIGS
  varying float vSpray;
  #endif
  void faded() { float grain = treeGrain(); if (grain < vBand.x || grain >= vBand.y) discard; }
  bool is(float shape) { return abs(vShape - shape) < 0.5; }
  bool blooms() { return (vShape > 14.5 && vShape < 16.5) || is(22.0) || is(23.0); } // cherries, jacarandas and ipês
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  ${foliage}
  vec3 treeColor(vec3 tint, float through, vec3 n) {
    vec3 eye = normalize(cameraPosition - vPos);
    bool needles = vForm >= 0.0;
    vec3 scale = needles ? vec3(1.7, 3.8, 1.7) : vec3(1.5);
    if (vForm == 0.0 && vLeaf < 0.5) scale = vec3(5.2, 2.1, 5.2);
    float close = 1.0 - smoothstep(350.0, 1100.0, vDist), clump = noise(vPos * scale);
    // A cherry in flower. The flowers sit in small sprays with gaps between them, so the sky and the branches show through.
    #ifdef TWIGS
    float bloom = flowering;
    #else
    float bloom = blooms() ? uBloom : 0.0;
    #endif
    float spray = bloom > 0.0 ? noise(vPos * 2.1 + 3.0) * 0.55 + noise(vPos * 5.3) * 0.45 : 0.0;
    #ifndef TWIGS
    // Close enough to tell one bunch of leaves from the next, a crown is rough: light catches the bunches and shade fills the gaps. Each size of bunch fades out before it is smaller than a pixel, so nothing flickers.
    vec3 bumpy = n;
    float px = max(length(dFdx(vPos)), length(dFdy(vPos)));
    if (vLeaf > 0.5 && !needles && !is(3.0) && px < 1.1) {
      vec3 size = 1.0 - smoothstep(vec3(0.55, 0.22, 0.09), vec3(1.1, 0.45, 0.18), vec3(px));
      float rough = 0.55 * (noise(vPos * 0.95 + 5.0) - 0.5) * size.x;
      if (size.y > 0.0) rough += 0.34 * (noise(vPos * 2.7) - 0.5) * size.y;
      if (size.z > 0.0) rough += 0.17 * (noise(vPos * 6.8 + 9.0) - 0.5) * size.z;
      vec3 east = dFdx(vPos), north = dFdy(vPos), a = cross(north, n), b = cross(n, east);
      float det = dot(east, a);
      bumpy = normalize((abs(det) + 1e-7) * n - 2.6 * sign(det) * (dFdx(rough) * a + dFdy(rough) * b));
      clump = mix(clump, clamp(0.47 + rough * 2.2, 0.0, 1.0), size.x);
    }
    #endif
    // Leaves end raggedly, so the outline never looks like a ball.
    #ifndef TWIGS
    if (vLeaf > 0.5 && !is(3.0) && close > 0.0) {
      float edge = abs(dot(n, eye)), cut = needles ? 0.0 : 0.30 + 1.05 * edge;
      if (needles) {
        // The normal points up at the spire. Measure the edge across the
        // trunk instead, so the sky breaks through the sides, not the centre.
        float side = abs(dot(n.xz, eye.xz)) / max(0.01, length(n.xz));
        cut = 0.06 + 0.88 * side + 0.93 * (clump - 0.5) - 0.17 * vSpray + 0.42 * abs(eye.y);
        cut -= 0.16 * smoothstep(0.71, 0.98, vUp);
        if (vForm == 0.0) cut -= 0.08;
      }
      cut += 1.0 - close;
      // Noise never passes 1, so most of a crown needs no look at it.
      if (cut < 1.0 && (needles ? noise(vPos * vec3(4.6, 8.4, 4.6) + 7.0) : noise(vPos * 1.1 + 3.0) * 0.55 + noise(vPos * 3.1 + 7.0) * 0.45) > cut) discard;
    }
    // For someone standing beside it, each spray breaks up into single flowers.
    float foot = bloom > 0.0 ? bloom * (1.0 - smoothstep(18.0, 70.0, vDist)) : 0.0;
    if (vLeaf > 0.5 && (spray < 0.43 * close * bloom || (foot > 0.0 && noise(vPos * 17.0) + spray * 0.5 < 0.72 * foot))) discard;
    #endif
    #ifndef TWIGS
    n = bumpy;
    #endif
    vec3 green = mix(vec3(0.22, 0.28, 0.15), vec3(0.34, 0.37, 0.21), vSeed);
    vec3 bark = vec3(0.34, 0.29, 0.24);
    if (needles) {
      if (is(2.0)) green *= vec3(0.72, 0.84, 0.92);
      green *= mix(vec3(0.89, 0.94, 1.02), vec3(1.12, 1.06, 0.97), vSeed);
      if (vForm == 0.0) {
        bark = vec3(0.52, 0.31, 0.18) * (0.66 + 0.44 * smoothstep(0.01, 0.08, abs(clump - 0.5)));
      } else if (vForm == 1.0) bark = vec3(0.45, 0.265, 0.17);
      #ifndef TWIGS
      green *= (vForm == 0.0 ? 0.89 : vForm == 2.0 ? 0.82 : 0.77) + 0.32 * vSpray;
      #endif
    } else if (vShape < 1.5) green *= mix(vec3(0.70, 0.87, 0.92), vec3(1.05, 1.10, 0.86), fract(vSeed * 7.3)); // from bluish and dark to yellowish and light
    else if (is(3.0)) { green *= vec3(1.02, 1.08, 0.88); bark = vec3(0.45, 0.40, 0.33); }
    else if (is(4.0)) green *= vec3(0.70, 0.82, 0.80);
    else if (is(5.0)) { green *= vec3(1.22, 1.20, 1.02); bark = mix(vec3(0.80, 0.79, 0.75), vec3(0.20, 0.19, 0.18), close * step(0.70, noise(vPos * vec3(2.0, 9.0, 2.0)))); }
    else if (is(6.0)) { green *= vec3(1.20, 1.16, 0.96); bark = mix(vec3(0.66, 0.64, 0.52), vec3(0.42, 0.40, 0.31), close * smoothstep(0.45, 0.6, noise(vPos * vec3(5.0, 3.0, 5.0)))); }
    else if (is(7.0)) green *= vec3(0.74, 0.92, 0.72);
    else if (is(8.0) || is(22.0) || is(23.0)) green *= vec3(1.20, 1.28, 0.88);
    else if (is(9.0)) { green = mix(green, vec3(0.37, 0.42, 0.34), 0.75); bark = vec3(0.70, 0.64, 0.56); }
    else if (is(10.0)) green = mix(vec3(0.27, 0.12, 0.14), vec3(0.36, 0.16, 0.18), vSeed);
    else if (is(11.0)) green *= vec3(1.09, 1.23, 0.89);
    else if (is(12.0)) { green *= vec3(0.56, 0.72, 0.69); bark = vec3(0.42, 0.29, 0.22); }
    else if (is(13.0)) { green *= vec3(0.78, 0.99, 0.78); bark = vec3(0.49, 0.44, 0.38); }
    else if (is(14.0)) green *= vec3(0.76, 0.85, 0.73);
    // Chamise, sage and scrub oak, from gray green to dark olive.
    else if (is(24.0)) green = mix(green * vec3(0.80, 0.89, 0.81), vec3(0.305, 0.33, 0.26), 0.35 + 0.4 * fract(vSeed * 5.1)); // dull and dark, as chaparral is beside dry grass
    // Gray-green olives, dark street evergreens, and the red bark of the strawberry tree 'Marina'.
    else if (is(17.0)) { green *= vec3(0.62, 0.75, 0.66); bark = vec3(0.45, 0.42, 0.38); }
    else if (is(18.0)) { green = mix(green, vec3(0.43, 0.46, 0.38), 0.75); bark = vec3(0.45, 0.42, 0.37); }
    else if (is(19.0)) {
      green *= vec3(0.86, 0.93, 0.92);
      // Red brushes stand at the ends of the twigs. From far away they are only a tinge.
      float brush = noise(vPos * 5.2 + 11.0);
      green = mix(green, vec3(0.62, 0.10, 0.11), mix(0.06, smoothstep(0.60, 0.70, brush) * 0.85, close));
    }
    else if (is(20.0)) green *= vec3(1.10, 1.20, 0.92);
    else if (is(21.0)) { green *= vec3(0.74, 0.88, 0.66); bark = vec3(0.60, 0.27, 0.17); }
    else if (vShape > 14.5) {
      bark = vec3(0.20, 0.16, 0.15);
      #ifdef TWIGS
      bark *= 1.6; // the picture of the bark has its own dark cracks
      #endif
    }
    vec3 c = (vLeaf > 0.5 ? green * leafShade(clump, close) : bark) * tint;
    if (bloom > 0.0 && vLeaf > 0.5) {
      // Kanzan is pink, a jacaranda violet, an ipê yellow, and the others are nearly white. Buds and shade between the flowers are deeper than the petals.
      bool pink = is(16.0), violet = is(22.0), yellow = is(23.0);
      vec3 petal = pink ? mix(vec3(0.95, 0.36, 0.55), vec3(0.98, 0.47, 0.64), vSeed) : mix(vec3(0.95, 0.84, 0.88), vec3(1.02, 0.95, 0.96), vSeed);
      if (violet) petal = mix(vec3(0.51, 0.42, 0.72), vec3(0.64, 0.54, 0.84), vSeed);
      if (yellow) petal = mix(vec3(0.95, 0.70, 0.06), vec3(1.02, 0.82, 0.14), vSeed);
      petal *= 1.0 + close * (clump - 0.5) * 0.3;
      petal = mix(petal * (pink ? vec3(0.66, 0.50, 0.54) : yellow ? vec3(0.80, 0.68, 0.40) : vec3(0.78, 0.69, 0.73)), petal, smoothstep(0.40, 0.66, spray));
      #ifdef TWIGS
      petal *= tint;
      #else
      float near = 1.0 - smoothstep(60.0, 260.0, vDist);
      petal *= 1.0 + near * (noise(vPos * 13.0) - 0.5) * 0.5;
      petal = mix(petal, vec3(0.50, 0.24, 0.27), near * step(pink ? 0.80 : 0.86, noise(vPos * 9.0 + 5.0)) * 0.6);
      #endif
      c = mix(c, petal, bloom);
    }
    c = leafSnow(c, n.y, clump);
    float sun = (max(dot(n, uSun) * 0.75 + 0.25, 0.0) + through) * (1.0 - uStorm * 0.75);
    c *= uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * sun * 0.72;
    c *= vLeaf > 0.5 ? mix(0.62, 1.05, smoothstep(0.25, 0.85, vUp)) : 0.95;
    return c;
  }
`;

export const plainFragment = /* glsl */ `
  ${treeLight}
  uniform float uDark;
  void main() {
    faded();
    #ifdef SHADOW
    gl_FragColor = vec4(0.0, 0.0, 0.02, uDark);
    #else
    gl_FragColor = vec4(treeColor(vec3(1.0), 0.0, normalize(vNormal2)), 1.0);
    #endif
  }
`;

export const leafyFragment = /* glsl */ `
  ${treeLight}
  uniform sampler2D uTwigs, uSlopes;
  uniform highp sampler2DArray uBark;
  uniform float uDark;
  varying vec2 vTwig;
  varying vec4 vBough;
  /** One spray of cherry flowers, five petals each. From across the street it is a ragged cushion instead, or the petals would flicker. */
  float flowers(float wide, out vec3 tint) {
    vec2 at = (fract(vTwig * 4.0) - 0.0625) / 0.875, q = at * 10.0, cell = floor(q);
    float own = floor(vBough.z * 97.0), away = length(at - 0.5) * 2.0, small = smoothstep(0.2, 0.6, wide * 45.7);
    vec3 key = vec3(cell, own);
    vec2 p = fract(q) - 0.5 + 0.24 * (vec2(hash(key + 3.0), hash(key + 9.0)) - 0.5);
    float turn = atan(p.y, p.x) + 6.28 * hash(key + 5.0), r = length(p), petal = 0.46 * (0.7 + 0.3 * abs(cos(turn * 2.5)));
    float edge = clamp(wide * 45.7, 0.02, 0.3);
    float one = (1.0 - smoothstep(petal - edge, petal + edge, r)) * float(hash(key) < 1.3 - 0.75 * away);
    float all = 1.0 - smoothstep(-0.1, 0.1, away - 0.5 - 0.5 * noise(vec3(at * 4.0, own)));
    float shade = 0.86 + 0.24 * hash(key + 1.0), light = 0.72 + 0.28 * clamp(vBough.x, 0.0, 1.2);
    // A Kanzan's flower is full of petals, so its middle is hardly darker.
    vec3 flower = mix(is(16.0) || is(22.0) || is(23.0) ? vec3(0.88, 0.84, 0.88) : vec3(0.78, 0.42, 0.5), vec3(is(16.0) ? 1.12 : 1.0), smoothstep(0.05, 0.2, r)) * shade;
    tint = mix(flower, vec3(0.93), small) * light;
    return mix(one, all, small);
  }
  void main() {
    faded();
    #ifdef SHADOW
    if (vLeaf > 0.5 && textureLod(uTwigs, vTwig, 1.0).a < 0.5) discard;
    gl_FragColor = vec4(0.0, 0.0, 0.02, uDark);
    #else
    vec3 dx = dFdx(vPos), dy = dFdy(vPos);
    vec2 ux = dFdx(vTwig), uy = dFdy(vTwig);
    float turn = sign(ux.x * uy.y - uy.x * ux.y);
    vec3 along = normalize(dx * uy.y - dy * ux.y) * turn;
    vec3 up = normalize(dx * uy.x - dy * ux.x) * turn;
    float alpha = 1.0, through = 0.0;
    vec3 tint, slope;
    // A cherry's sprays carry flowers instead of leaves, more of them as it comes out.
    if (vLeaf > 0.5 && blooms() && fract(vBough.z * 57.3) < uBloom) {
      flowering = 1.0;
      alpha = flowers(max(length(ux), length(uy)), tint);
      #ifdef COVER
      if (alpha <= 0.0) discard;
      #else
      if (alpha < 0.5) discard;
      #endif
      slope = vec3(0.502);
      through = 0.35 * pow(max(0.0, dot(normalize(vPos - cameraPosition), uSun)), 3.0);
    } else if (vLeaf > 0.5) {
      float size = float(textureSize(uTwigs, 0).x);
      float lod = clamp(log2(size * max(length(ux), length(uy))), 0.0, log2(size / 32.0));
      vec4 twig = textureLod(uTwigs, vTwig, lod);
      // A spray seen edge on would otherwise stretch one texel into a streak.
      twig.a *= smoothstep(0.025, 0.14, abs(dot(normalize(cross(dx, dy)), normalize(cameraPosition - vPos))));
      #ifdef COVER
      float edge = clamp(fwidth(twig.a) * 0.5, 0.01, 0.4);
      alpha = smoothstep(0.5 - edge, 0.5 + edge, twig.a);
      if (alpha <= 0.0) discard;
      #else
      if (twig.a < 0.5) discard;
      #endif
      slope = textureLod(uSlopes, vTwig, lod).rgb;
      float warmth = fract(vBough.z * 7.7) * 0.65 + clamp(vBough.x - 0.45, 0.0, 1.0) * 0.35;
      vec3 tone = mix(vec3(0.89, 0.95, 1.1), vec3(1.11, 1.05, 0.9), warmth);
      tint = twig.rgb * (255.0 / 144.0) * tone * vBough.x * (0.9 + 0.2 * fract(vBough.z * 23.1));
      through = 0.72 * slope.b * vBough.x * pow(max(0.0, dot(normalize(vPos - cameraPosition), uSun)), 3.0);
    } else {
      tint = texture(uBark, vec3(vTwig, vBough.w)).rgb * (255.0 / 144.0);
      slope = texture(uBark, vec3(vTwig, vBough.w + 4.0)).rgb;
      tint *= 0.77 + 0.46 * slope.b;
    }
    vec3 bent = along * (slope.r - 0.502) + up * (slope.g - 0.502);
    vec3 n = normalize(normalize(vNormal2) + bent * (vLeaf > 0.5 ? (gl_FrontFacing ? 1.5 : -1.5) : 2.2));
    if (is(13.0) && vLeaf > 0.5) through += 0.16 * pow(max(0.0, dot(n, normalize(uSun + normalize(cameraPosition - vPos)))), 16.0);
    vec3 c = treeColor(tint, through, n);
    #ifdef COVER
    gl_FragColor = vec4(c, alpha);
    #else
    gl_FragColor = vec4(c, 1.0);
    #endif
    #endif
  }
`;
