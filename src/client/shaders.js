import*as o from"three";import{TEAM_ACCENT as l,TEAM_PAINT as v}from"../sim/types.js";function f(){const e=[],i=[];for(let t=0;t<16;t++){const a=l[t%l.length],r=v[t%v.length];e.push(new o.Vector3(a[0],a[1],a[2])),i.push(new o.Vector3(r[0],r[1],r[2]))}return{uTime:{value:0},uDt:{value:0},uSun:{value:new o.Vector3(.45,.8,.35).normalize()},uFogColor:{value:new o.Color(.66,.74,.82)},uFogNear:{value:900},uFogFar:{value:5200},uAccent:{value:e},uPaint:{value:i},uSelTeam:{value:0},uZoom:{value:1}}}const c=`
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uDt;
  uniform vec3 uAccent[16];
  uniform vec3 uPaint[16];
  vec2 rot(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(p.x * c + p.y * s, -p.x * s + p.y * c);
  }
`,n=`
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec3 uSun;
  vec3 applyFog(vec3 c, float dist) {
    float f = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
    return mix(c, uFogColor, f);
  }
`;function m(e,i=0,t=!1){return new o.RawShaderMaterial({glslVersion:o.GLSL3,uniforms:{...e,uBob:{value:i},uAir:{value:t?1:0}},vertexShader:`
      ${c}
      uniform float uBob;
      uniform float uAir;
      uniform float uZoom;
      in vec3 position;
      in vec3 normal;
      in vec3 color;
      in float zone;
      in float part;
      in vec2 pv;
      in vec3 iPos;
      in vec2 iRot;
      in vec2 iVel;
      in float iMeta;
      out vec3 vCol;
      out vec3 vNor;
      out float vDist;
      void main() {
        float firing = step(255.5, iMeta);
        float m2 = iMeta - firing * 256.0;
        float team = mod(m2, 16.0);
        float hpf = floor(m2 / 16.0) / 15.0;
        float yaw = iRot.x;
        float speed = length(iVel);
        float walk = step(0.25, speed);
        float phase = uTime * (3.0 + speed * 1.1) + float(gl_InstanceID) * 1.7;
        vec3 p = position * uZoom;
        vec3 n = normal;
        float dTurret = iRot.y - yaw;
        if (part > 0.5 && part < 2.5) {
          vec2 q = p.xz - pv;
          if (part > 1.5) q.y -= firing * 0.45;
          q = rot(q, dTurret);
          p.xz = q + pv;
          n.xz = rot(n.xz, dTurret);
        } else if (part > 2.5 && part < 3.5) {
          vec2 q = rot(p.xz - pv, uTime * 24.0 + float(gl_InstanceID));
          p.xz = q + pv;
        } else if (part > 3.5 && part < 5.5) {
          float side = part < 4.5 ? 1.0 : -1.0;
          float w = clamp(1.0 - p.y / 0.8, 0.0, 1.0);
          p.z += sin(phase) * 0.32 * side * w * walk;
          p.y += max(0.0, cos(phase) * side) * 0.08 * w * walk;
        } else if (part > 5.5 && part < 6.5) {
          p.z += sin(uTime * 5.0 + p.x * 2.0) * 0.12;
        }
        p.y += abs(sin(phase * 2.0)) * uBob * walk;
        vec2 xz = rot(p.xz, yaw);
        n.xz = rot(n.xz, yaw);
        float adv = min(uDt, 0.3);
        vec3 world = vec3(iPos.x + xz.x + iVel.x * adv, iPos.y + p.y, iPos.z + xz.y + iVel.y * adv);
        vec3 acc = uAccent[int(team)];
        vec3 pnt = uPaint[int(team)];
        vec3 c = color;
        if (zone > 0.5 && zone < 1.5) c = mix(pnt, acc, 0.55) * (0.75 + color.g * 0.7);
        else if (zone > 1.5) c = acc;
        float dmg = 0.62 + 0.38 * hpf;
        vCol = c * dmg;
        vNor = n;
        vec4 mv = modelViewMatrix * vec4(world, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      precision highp float;
      ${n}
      in vec3 vCol;
      in vec3 vNor;
      in float vDist;
      out vec4 outColor;
      void main() {
        vec3 n = normalize(vNor);
        float l = max(dot(n, uSun), 0.0);
        float hemi = 0.5 + 0.5 * n.y;
        vec3 c = vCol * (0.38 + 0.3 * hemi + 0.62 * l);
        outColor = vec4(applyFog(c, vDist), 1.0);
      }`,side:o.FrontSide})}function s(e,i=12){return new o.RawShaderMaterial({glslVersion:o.GLSL3,uniforms:{...e,uHeight:{value:i}},vertexShader:`
      ${c}
      uniform float uHeight;
      in vec3 position;
      in vec3 normal;
      in vec3 color;
      in float zone;
      in float part;
      in vec2 pv;
      in vec3 iPos;
      in vec4 iInfo;   // yaw, team, progress, hp fraction
      out vec3 vCol;
      out vec3 vNor;
      out float vDist;
      out float vLocalY;
      out float vProg;
      void main() {
        float team = iInfo.y;
        vec3 p = position;
        vec3 n = normal;
        if (part > 5.5 && part < 6.5) p.z += sin(uTime * 4.0 + p.x * 1.5) * 0.35;
        if (part > 6.5) {
          p.y *= max(iInfo.z, 0.02) * uHeight;
        }
        vec2 xz = rot(p.xz, iInfo.x);
        n.xz = rot(n.xz, iInfo.x);
        vec3 world = vec3(iPos.x + xz.x, iPos.y + p.y, iPos.z + xz.y);
        vec3 acc = uAccent[int(team)];
        vec3 pnt = uPaint[int(team)];
        vec3 c = color;
        if (zone > 0.5 && zone < 1.5) c = mix(c, acc * 0.95 + pnt * 0.1, 0.34);
        else if (zone > 1.5) c = acc;
        float hp = iInfo.w;
        vCol = c * (0.55 + 0.45 * hp);
        vNor = n;
        vLocalY = p.y;
        vProg = iInfo.z;
        vec4 mv = modelViewMatrix * vec4(world, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      precision highp float;
      ${n}
      uniform float uHeight;
      in vec3 vCol;
      in vec3 vNor;
      in float vDist;
      in float vLocalY;
      in float vProg;
      out vec4 outColor;
      void main() {
        if (vProg < 1.0 && vLocalY > vProg * uHeight) discard;
        vec3 n = normalize(vNor);
        float l = max(dot(n, uSun), 0.0);
        float hemi = 0.5 + 0.5 * n.y;
        vec3 c = vCol * (0.36 + 0.3 * hemi + 0.66 * l);
        if (vProg < 1.0) c = mix(c, vec3(0.75, 0.7, 0.55), 0.25);
        outColor = vec4(applyFog(c, vDist), 1.0);
      }`})}function p(e,i,t,a,r){return new o.RawShaderMaterial({glslVersion:o.GLSL3,uniforms:{...e,uColor:{value:i},uOwner:{value:t},uMapSize:{value:a},uQw:{value:r},uBorders:{value:1},uFill:{value:.2},uGrid:{value:0},uBorderW:{value:.12}},vertexShader:`
      uniform mat4 modelViewMatrix;
      uniform mat4 projectionMatrix;
      in vec3 position;
      in vec3 normal;
      out vec3 vNor;
      out vec3 vWorld;
      out float vDist;
      void main() {
        vNor = normal;
        vWorld = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      precision highp float;
      ${n}
      uniform sampler2D uColor;
      uniform sampler2D uOwner;
      uniform float uMapSize;
      uniform float uQw;
      uniform float uBorders;
      uniform float uFill;
      uniform float uGrid;
      uniform float uBorderW;
      uniform vec3 uAccent[16];
      in vec3 vNor;
      in vec3 vWorld;
      in float vDist;
      out vec4 outColor;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float ownerAt(vec2 cell) {
        vec2 uv = (cell + 0.5) / uQw;
        if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return -1.0;
        return texture(uOwner, uv).a * 255.0 - 1.0;
      }
      void main() {
        vec2 uv = vWorld.xz / uMapSize + 0.5;
        vec3 base = texture(uColor, uv).rgb;
        // fine detail, so the ground is not a flat wash close up
        float d = vnoise(vWorld.xz * 0.35) * 0.5 + vnoise(vWorld.xz * 1.3) * 0.3 + vnoise(vWorld.xz * 4.0) * 0.2;
        base *= 0.86 + 0.28 * d;
        vec3 n = normalize(vNor);
        float l = max(dot(n, uSun), 0.0);
        vec3 c = base * (0.45 + 0.7 * l);
        // the land
        vec2 cell = uv * uQw;
        vec2 ci = floor(cell);
        float o = ownerAt(ci);
        if (o >= 0.0) {
          vec3 tc = uAccent[int(o + 0.5)];
          c = mix(c, c * 0.65 + tc * 0.45, uFill);
          if (uBorders > 0.5) {
            vec2 f = fract(cell);
            // distance to the nearest cell edge on each side, and whether the neighbour there is another owner
            float edge = 0.0;
            float w = uBorderW;
            if (f.x < w && ownerAt(ci + vec2(-1.0, 0.0)) != o) edge = max(edge, 1.0 - f.x / w);
            if (f.x > 1.0 - w && ownerAt(ci + vec2(1.0, 0.0)) != o) edge = max(edge, 1.0 - (1.0 - f.x) / w);
            if (f.y < w && ownerAt(ci + vec2(0.0, -1.0)) != o) edge = max(edge, 1.0 - f.y / w);
            if (f.y > 1.0 - w && ownerAt(ci + vec2(0.0, 1.0)) != o) edge = max(edge, 1.0 - (1.0 - f.y) / w);
            c = mix(c, tc * 1.25 + 0.15, edge * 0.85);
          }
        }
        if (uGrid > 0.5) {
          vec2 g = abs(fract(vWorld.xz / 100.0 - 0.5) - 0.5) * 100.0;
          float line = 1.0 - smoothstep(0.0, 1.2, min(g.x, g.y));
          c = mix(c, vec3(1.0), line * 0.18);
        }
        outColor = vec4(applyFog(c, vDist), 1.0);
      }`})}function d(e){return new o.RawShaderMaterial({glslVersion:o.GLSL3,transparent:!0,depthWrite:!1,uniforms:{...e},vertexShader:`
      uniform mat4 modelViewMatrix;
      uniform mat4 projectionMatrix;
      in vec3 position;
      out vec3 vWorld;
      out float vDist;
      void main() {
        vWorld = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      precision highp float;
      ${n}
      uniform float uTime;
      in vec3 vWorld;
      in float vDist;
      out vec4 outColor;
      void main() {
        vec2 p = vWorld.xz;
        float w = sin(p.x * 0.05 + uTime * 0.8) * 0.5 + sin(p.y * 0.07 - uTime * 0.6) * 0.5 + sin((p.x + p.y) * 0.13 + uTime * 1.3) * 0.5;
        vec3 deep = vec3(0.09, 0.27, 0.42);
        vec3 shallow = vec3(0.2, 0.5, 0.58);
        vec3 c = mix(deep, shallow, 0.5 + 0.2 * w);
        c += vec3(0.08) * pow(max(w, 0.0), 3.0);
        outColor = vec4(applyFog(c, vDist), 0.82);
      }`})}export{s as makeBuildingMaterial,f as makeSharedUniforms,p as makeTerrainMaterial,m as makeUnitMaterial,d as makeWaterMaterial};
