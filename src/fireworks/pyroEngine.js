// SPDX-License-Identifier: CC-BY-NC-SA-4.0
// Project: 2027 跨年烟火大会 (flight-to-2027)
// Author: 吮指原味小p (cccwinp) — https://v.douyin.com/0xs1NcfouF0/
// Repo: https://github.com/cccwinp/flight-to-2027
// Non-commercial use only. Keep author attribution & LICENSE notice intact.

import * as THREE from 'three';
import { createSmokeTexture, createStarburstTexture } from './textures.js';

const WATER_Y=0;

export const PYRO_PALETTES = {
  kamuroGold: {
    core: new THREE.Color(0xfffef6),
    head: new THREE.Color(0xffe6a6),
    tail: new THREE.Color(0xe8751a),
    smoke: new THREE.Color(0xffc990),
  },
  titaniumWhite: {
    core: new THREE.Color(0xffffff),
    head: new THREE.Color(0xfff6e2),
    tail: new THREE.Color(0xdc9440),
    smoke: new THREE.Color(0xe8eefc),
  },
  amberCopper: {
    core: new THREE.Color(0xfff4d6),
    head: new THREE.Color(0xffa442),
    tail: new THREE.Color(0xc83d10),
    smoke: new THREE.Color(0xffa86a),
  },
  crimsonGold: {
    core: new THREE.Color(0xfff2ee),
    head: new THREE.Color(0xff4a5e),
    tail: new THREE.Color(0xd97706),
    smoke: new THREE.Color(0xff92a0),
  },
  sakuraRose: {
    core: new THREE.Color(0xfff2f8),
    head: new THREE.Color(0xff84bc),
    tail: new THREE.Color(0xe11d6e),
    smoke: new THREE.Color(0xffaad0),
  },
  sapphireCyan: {
    core: new THREE.Color(0xe8fffe),
    head: new THREE.Color(0x42eedc),
    tail: new THREE.Color(0x2563eb),
    smoke: new THREE.Color(0x80e8e4),
  },
  amethystGold: {
    core: new THREE.Color(0xfaf2ff),
    head: new THREE.Color(0xc27dfc),
    tail: new THREE.Color(0xee8e18),
    smoke: new THREE.Color(0xd6aeff),
  },
  emeraldGold: {
    core: new THREE.Color(0xecfdf5),
    head: new THREE.Color(0x4ee896),
    tail: new THREE.Color(0xee8e18),
    smoke: new THREE.Color(0x8ff0bc),
  },
};

const TRAIL_NODES = 16;

// Shibuya adaptation. Keep the same Float32 coefficient rounding as the
// original per-spark arrays. Powers stay doubles until the velocity write.
const CORE=0, PISTIL=1, WILLOW=2, LIFT=3, TRACE=4;
const drag = new Float32Array([.928,.964,.97,.93,.94]);
const gravity = new Float32Array([5.2,7.2,10.5,4.2,7.2]);

function uploadRange(attr, start, count) {
  if (attr.clearUpdateRanges && attr.addUpdateRange) {
    attr.clearUpdateRanges();
    if (count > 0) attr.addUpdateRange(start, count);
  }
  attr.needsUpdate = true;
}

const encode = v => Math.min(255, Math.max(0, Math.round(Math.sqrt(Math.max(0, v)) * 255)));
function packColorSqrt(arr, idx, c) {
  arr[idx] = encode(c.r);
  arr[idx + 1] = encode(c.g);
  arr[idx + 2] = encode(c.b);
}

export class PhotorealPyroEngine {
  constructor(scene, onBoomAudio, onCityFlash, onLaunchAudio, isMobile = false) {
    this.scene = scene;
    this.onBoomAudio = onBoomAudio || (() => {});
    this.onCityFlash = onCityFlash || (() => {});
    this.onLaunchAudio = onLaunchAudio || (() => {});
    this.isMobile = !!isMobile;

    // Desktop & Mobile adaptive capacity (paired with O(1) active compaction + setDrawRange for 3-4x FPS!)

    this.maxRays = this.isMobile ? 1640 : 3432;
    this.maxSparks = this.isMobile ? 12648 : 28988;
    this.maxSmoke = this.isMobile ? 22 : 38;
    this.maxFlashes = this.isMobile ? 7 : 12;
    this.densityScale = this.isMobile ? 0.379 : 0.739;
    this.sizeBoost = this.isMobile ? 1.261 : 1.027;

    this.smokeTextures = [createSmokeTexture(1), createSmokeTexture(2), createSmokeTexture(3)];
    this.starburstTex = createStarburstTexture();

    // Dynamic ambient flash memory so existing billowing smoke clouds get warmly re-illuminated by new explosions!
    this.lastFlashPos = new THREE.Vector3(0, 40, 0);
    this.lastFlashColor = new THREE.Color(0xffd28a);
    this.lastFlashEnergy = 0;

    this._initRibbonStreaks();
    this._initSparkField();
    this._initSmokePool();
    this._initFlashPool();

    this.rockets = [];
    this._sparkStaticMin = 0;
    this._sparkStaticMax = -1;
    this.bokehBoost = 0;
  }

  _initRibbonStreaks() {
    this.activeRays = 0;
    this.rayOverwriteCursor = 0;
    this.rays = new Array(this.maxRays);
    for (let i = 0; i < this.maxRays; i++) {
      this.rays[i] = {
        active: false,
        owner: null,
        staticDirty: true,
        life: 0,
        maxLife: 1,
        vx: 0, vy: 0, vz: 0,
        drag: 0.96,
        grav: 9.0,
        width: 0.36,
        sparkRate: 0.42,
        flickerSeed: Math.random() * 100,
        cHead: new THREE.Color(0xffe6a6),
        cTail: new THREE.Color(0xe8751a),
        hx: new Float32Array(TRAIL_NODES),
        hy: new Float32Array(TRAIL_NODES),
        hz: new Float32Array(TRAIL_NODES),
        sampleAcc: 0,
        sampleInterval: 0.019,
      };
    }

    const vertsPerRay = TRAIL_NODES * 2;
    const totalVerts = this.maxRays * vertsPerRay;
    const quadsPerRay = TRAIL_NODES - 1;
    const indices = new Uint32Array(this.maxRays * quadsPerRay * 6);

    this.rPos = new Float32Array(totalVerts * 3);
    this.rNext = new Float32Array(totalVerts * 3);
    this.rSide = new Float32Array(totalVerts);
    this.rU = new Float32Array(totalVerts);
    this.rWidth = new Float32Array(totalVerts);
    this.rLife = new Float32Array(totalVerts);
    this.rColorHead = new Uint8Array(totalVerts * 3);
    this.rColorTail = new Uint8Array(totalVerts * 3);
    this.rSeed = new Float32Array(totalVerts);

    let idxOff = 0;
    for (let r = 0; r < this.maxRays; r++) {
      const baseV = r * vertsPerRay;
      for (let n = 0; n < TRAIL_NODES; n++) {
        const u = n / (TRAIL_NODES - 1);
        const vL = baseV + n * 2;
        const vR = vL + 1;
        this.rSide[vL] = -1;
        this.rSide[vR] = 1;
        this.rU[vL] = u;
        this.rU[vR] = u;
      }
      for (let q = 0; q < quadsPerRay; q++) {
        const a = baseV + q * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices[idxOff++] = a; indices[idxOff++] = b; indices[idxOff++] = c;
        indices[idxOff++] = b; indices[idxOff++] = d; indices[idxOff++] = c;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(this.rPos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aNext', new THREE.BufferAttribute(this.rNext, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSide', new THREE.BufferAttribute(this.rSide, 1));
    geo.setAttribute('aU', new THREE.BufferAttribute(this.rU, 1));
    geo.setAttribute('aWidth', new THREE.BufferAttribute(this.rWidth, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLife', new THREE.BufferAttribute(this.rLife, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColorHead', new THREE.BufferAttribute(this.rColorHead, 3, true).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColorTail', new THREE.BufferAttribute(this.rColorTail, 3, true).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(this.rSeed, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);

    this.ribbonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: window.innerWidth / window.innerHeight },
        uGlowMul: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aNext;
        attribute float aSide;
        attribute float aU;
        attribute float aWidth;
        attribute float aLife;
        attribute vec3 aColorHead;
        attribute vec3 aColorTail;
        attribute float aSeed;

        uniform float uAspect;
        varying float vSide;
        varying float vU;
        varying float vLife;
        varying vec3 vColorHead;
        varying vec3 vColorTail;
        varying float vSeed;

        void main() {
          vSide = aSide;
          vU = aU;
          vLife = aLife;
          vColorHead = aColorHead * aColorHead;
          vColorTail = aColorTail * aColorTail;
          vSeed = aSeed;

          if (aLife <= 0.001) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          vec4 clipCur = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 clipNext = projectionMatrix * modelViewMatrix * vec4(aNext, 1.0);

          vec2 ndcCur = clipCur.xy / max(0.001, abs(clipCur.w));
          vec2 ndcNext = clipNext.xy / max(0.001, abs(clipNext.w));

          vec2 dir = ndcNext - ndcCur;
          dir.x *= uAspect;
          float len = length(dir);
          vec2 perp = len > 0.00001 ? vec2(-dir.y, dir.x) / len : vec2(0.0, 1.0);
          perp.x /= uAspect;

          float nose = smoothstep(0.0, 0.08, aU);
          float taper = nose * mix(1.0, 0.14, pow(aU, 0.70));
          float lifeWidth = smoothstep(0.0, 0.22, aLife) * (0.48 + 0.52 * aLife);

          float worldPx = aWidth * 0.886 * taper * lifeWidth;
          vec2 screenOff = perp * aSide * worldPx;

          vec4 outClip = clipCur;
          outClip.xy += screenOff * max(0.55, clipCur.w * 0.0125);
          gl_Position = outClip;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uGlowMul;
        varying float vSide;
        varying float vU;
        varying float vLife;
        varying vec3 vColorHead;
        varying vec3 vColorTail;
        varying float vSeed;

        void main() {
          if (vLife <= 0.001) discard;
          float edgeDist = abs(vSide);
          float edgeMask = 1.0 - smoothstep(0.25, 1.0, edgeDist);
          float core = exp(-edgeDist * edgeDist * 6.8) * edgeMask;
          float glow = exp(-edgeDist * edgeDist * 2.2) * 0.44 * edgeMask;

          float grain = 0.695 + 0.305 * sin(vU * 66.0 - uTime * 36.0 + vSeed * 21.0);
          float sparkMod = mix(1.0, grain, smoothstep(0.06, 0.50, vU));

          float ht = (vU - 0.06) * 14.0;
          float hotTip = exp(-ht * ht);
          float noseFade = smoothstep(0.0, 0.055, vU);
          vec3 col = mix(vColorHead, vColorTail, smoothstep(0.05, 0.80, vU));
          col = mix(col, vec3(1.0, 0.99, 0.95), hotTip * 0.86);

          float tailFade = noseFade * pow(1.0 - clamp(vU, 0.0, 1.0), 1.25);
          float lifeFade = smoothstep(0.0, 0.28, vLife) * (0.38 + 0.62 * vLife);
          float alpha = (core + glow) * tailFade * lifeFade * sparkMod;

          vec3 finalCol = min(col * (1.02 + hotTip * 0.52 + core * 0.22) * uGlowMul, vec3(1.62));
          gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
        }
      `,
    });

    this.ribbonMesh = new THREE.Mesh(geo, this.ribbonMat);
    this.ribbonMesh.frustumCulled = false;
    this.ribbonMesh.renderOrder = 10;
    this.scene.add(this.ribbonMesh);
  }

  _initSparkField() {
    this.activeSparks = 0;
    this.sparkOverwriteCursor = 0;
    const N = this.maxSparks;
    this.sPos = new Float32Array(N * 3);
    this.sVel = new Float32Array(N * 3);
    this.sStrobe = new Float32Array(N);
    this.sCol = new Uint8Array(N * 3);
    this.sColEnd = new Uint8Array(N * 3);
    this.sLife = new Float32Array(N);
    this.sMaxLife = new Float32Array(N);
    this.sSize = new Float32Array(N);
    this.sKind = new Uint8Array(N);
    this.damping = new Float64Array(drag.length);
    this.sSeed = new Float32Array(N);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aCol', new THREE.BufferAttribute(this.sCol, 3, true).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColEnd', new THREE.BufferAttribute(this.sColEnd, 3, true).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLife', new THREE.BufferAttribute(this.sLife, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sSize, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(this.sSeed, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aStrobe', new THREE.BufferAttribute(this.sStrobe, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);

    this.sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.5) },
        uBokehBoost: { value: 0 },
        uGlowMul: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aCol;
        attribute vec3 aColEnd;
        attribute float aLife;
        attribute float aSize;
        attribute float aSeed;
        attribute float aStrobe;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uBokehBoost;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSoftBlur;

        void main() {
          float l = clamp(aLife, 0.0, 1.0);
          float age = 1.0 - l;
          vColor = mix(aCol * aCol, aColEnd * aColEnd, pow(age, 0.78));

          float twk = 1.0;
          if (aStrobe > 0.5) {
            float pulse = pow(max(0.0, sin(uTime * 22.0 + aSeed * 90.0)), 3.2);
            twk = 0.42 + 0.78 * pulse;
            // Preserve the spark's rich saturated hue (jewel-like shimmer, zero blinding white glare!)
            vColor = mix(vColor, min(vColor * 1.38 + vec3(0.05, 0.035, 0.01), vec3(1.14)), pulse * 0.52);
          } else {
            float crackle = 0.58 + 0.42 * sin(uTime * 26.0 + aSeed * 80.0);
            twk = mix(1.0, crackle, smoothstep(0.32, 0.90, age));
          }

          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(6.0, -mv.z);

          // Wide-angle sharp optics + tasteful sparse soft Gaussian near-lens glow (ZERO soap-bubble rings!)
          float nearEdge = 34.0 + uBokehBoost * 16.0;
          float coc = 1.0 - smoothstep(9.0, nearEdge, dist);
          float isNearBokeh = step(0.89 - uBokehBoost * 0.06, fract(aSeed * 37.13));
          vSoftBlur = coc * isNearBokeh;

          // Minimum 4.2 * uPixelRatio quad guarantees circular corner discard (r > 0.45) even as dying sparks fade!
          float rawPx = aSize * uPixelRatio * (232.0 / dist) * (0.72 + 0.28 * l);
          float sharpPx = clamp(rawPx, 3.58 * uPixelRatio, 8.1 * uPixelRatio);
          if (vSoftBlur > 0.01) {
            float blurPx = (16.0 + fract(aSeed * 7.3) * 26.0) * uPixelRatio * (0.65 + 0.40 * coc);
            gl_PointSize = mix(sharpPx, clamp(blurPx, 14.0, 44.0 * uPixelRatio), vSoftBlur);
          } else {
            gl_PointSize = sharpPx;
          }

          float nearAtten = mix(1.0, smoothstep(8.5, 22.0, dist), 1.0 - isNearBokeh);
          float energy = mix(nearAtten, 0.17 + 0.08 * (1.0 - coc), vSoftBlur);
          float lifeFade = pow(l, 0.96) * smoothstep(0.0, 0.16, l);
          float nearClip = smoothstep(6.0, 12.0, dist);

          vAlpha = clamp(lifeFade * twk * energy * nearClip, 0.0, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uGlowMul;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSoftBlur;
        void main() {
          if (vAlpha <= 0.004) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv);
          if (r > 0.46) discard;

          vec3 finalCol;
          float finalMask;
          if (vSoftBlur < 0.01) {
            float core = exp(-r * r * 58.0);
            float halo = exp(-r * r * 14.0) * 0.26;
            float edge = 1.0 - smoothstep(0.08, 0.45, r);
            finalMask = (core + halo) * edge * edge;
            finalCol = min(vColor * (1.04 + core * 0.22) * uGlowMul, vec3(1.56));
          } else if (vSoftBlur > 0.99) {
            float edge = 1.0 - smoothstep(0.10, 0.45, r);
            finalMask = exp(-r * r * 11.0) * edge * edge;
            finalCol = min(vColor * 0.92 * uGlowMul, vec3(1.24));
          } else {
            float core = exp(-r * r * 58.0);
            float halo = exp(-r * r * 14.0) * 0.26;
            float edgeS = 1.0 - smoothstep(0.08, 0.45, r);
            float sharpMask = (core + halo) * edgeS * edgeS;
            vec3 sharpCol = min(vColor * (1.04 + core * 0.22) * uGlowMul, vec3(1.56));
            float edgeB = 1.0 - smoothstep(0.10, 0.45, r);
            float softDisc = exp(-r * r * 11.0) * edgeB * edgeB;
            vec3 blurCol = min(vColor * 0.92 * uGlowMul, vec3(1.24));
            finalCol = mix(sharpCol, blurCol, vSoftBlur);
            finalMask = mix(sharpMask, softDisc, vSoftBlur);
          }
          float a = clamp(finalMask * vAlpha * 0.90, 0.0, 0.94);
          if (a < 0.003) discard;
          gl_FragColor = vec4(finalCol, a);
        }
      `,
    });

    this.sparkPoints = new THREE.Points(geo, this.sparkMat);
    this.sparkPoints.frustumCulled = false;
    this.sparkPoints.renderOrder = 12;
    this.scene.add(this.sparkPoints);
  }

  _initSmokePool() {
    this.smokeGroup = new THREE.Group();
    this.scene.add(this.smokeGroup);
    this.smokePool = [];
    this.smokeCursor = 0;
    for (let i = 0; i < this.maxSmoke; i++) {
      const tex = this.smokeTextures[i % this.smokeTextures.length];
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        color: 0xffffff,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 5;
      this.smokeGroup.add(sp);
      this.smokePool.push({
        sprite: sp,
        active: false,
        age: 0,
        maxAge: 6.8,
        baseScale: 28,
        growRate: 10,
        vx: 0, vy: 0, vz: 0,
        litColor: new THREE.Color(0xffcca0),
        rotSpeed: (Math.random() - 0.5) * 0.14,
      });
    }
  }

  _initFlashPool() {
    this.flashPool = [];
    this.flashCursor = 0;
    for (let i = 0; i < this.maxFlashes; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.starburstTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffffff,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 14;
      this.scene.add(sp);
      this.flashPool.push({
        sprite: sp,
        active: false,
        age: 0,
        maxAge: 0.44,
        peakScale: 34,
      });
    }
  }

  _spawnSpark(x, y, z, vx, vy, vz, cStart, cEnd, maxLife, size, kind, strobe = 0) {
    let i;
    if (this.activeSparks < this.maxSparks) {
      i = this.activeSparks++;
    } else {
      i = this.sparkOverwriteCursor;
      this.sparkOverwriteCursor = (i + 1) % this.maxSparks;
    }
    const i3 = i * 3;
    this.sPos[i3] = x; this.sPos[i3 + 1] = y; this.sPos[i3 + 2] = z;
    this.sVel[i3] = vx; this.sVel[i3 + 1] = vy; this.sVel[i3 + 2] = vz;
    packColorSqrt(this.sCol, i3, cStart);
    packColorSqrt(this.sColEnd, i3, cEnd);
    this.sLife[i] = 1.0;
    this.sMaxLife[i] = maxLife;
    this.sSize[i] = size * this.sizeBoost;
    this.sKind[i] = kind;
    this.sSeed[i] = Math.random();
    this.sStrobe[i] = strobe;
    if (this._sparkStaticMax < 0) {
      this._sparkStaticMin = i;
      this._sparkStaticMax = i;
    } else {
      if (i < this._sparkStaticMin) this._sparkStaticMin = i;
      if (i > this._sparkStaticMax) this._sparkStaticMax = i;
    }
  }

  _allocRay() {
    let r;
    if (this.activeRays < this.maxRays) {
      r = this.rays[this.activeRays++];
    } else {
      // A rocket writes the head of its own trail until detonation. Recycling
      // that object mid-flight would join the new star to the old rocket.
      const first = this.rayOverwriteCursor;
      do {
        r = this.rays[this.rayOverwriteCursor];
        this.rayOverwriteCursor = (this.rayOverwriteCursor + 1) % this.maxRays;
      } while (r.owner && this.rayOverwriteCursor !== first);
    }
    // Bounded fallback for a pool made up entirely of live rockets.
    if (r.owner) {
      r.owner.tailRay = null;
      r.owner = null;
    }
    r.active = true;
    r.staticDirty = true;
    return r;
  }

  _spawnRay(x, y, z, vx, vy, vz, cHead, cTail, maxLife, width, drag, grav, sparkRate, sampleInt = 0.019) {
    const r = this._allocRay();
    r.life = 1.0;
    r.maxLife = maxLife;
    r.vx = vx; r.vy = vy; r.vz = vz;
    r.drag = drag;
    r.grav = grav;
    r.width = width * (this.isMobile ? 1.15 : 1.0);
    r.sparkRate = sparkRate * this.densityScale;
    r.sampleInterval = sampleInt;
    r.sampleAcc = 0;
    r.flickerSeed = Math.random() * 100;
    r.cHead.copy(cHead);
    r.cTail.copy(cTail);
    for (let n = 0; n < TRAIL_NODES; n++) {
      r.hx[n] = x; r.hy[n] = y; r.hz[n] = z;
    }
    return r;
  }

  // RESTORED VOLUMETRIC LIT PYROTECHNIC SMOKE PLUMES (warmly illuminated by own burst & nearby explosions!)
  _spawnSmokeCloud(center, litColor, scale = 1.0, puffs = 6) {
    const nPuffs = Math.max(1, Math.round(puffs * (this.isMobile ? 0.65 : 1.0)));
    for (let k = 0; k < nPuffs; k++) {
      const s = this.smokePool[this.smokeCursor];
      this.smokeCursor = (this.smokeCursor + 1) % this.maxSmoke;
      s.active = true;
      s.age = 0;
      s.maxAge = 6.2 + Math.random() * 2.8;
      s.baseScale = (28 + Math.random() * 24) * scale;
      s.growRate = (10 + Math.random() * 7.5) * scale;
      s.litColor.copy(litColor);
      s.vx = (Math.random() - 0.5) * 5.2;
      s.vy = 2.0 + Math.random() * 3.0;
      s.vz = (Math.random() - 0.5) * 5.2;
      s.sprite.position.set(
        center.x + (Math.random() - 0.5) * 22 * scale,
        center.y + (Math.random() - 0.5) * 16 * scale,
        center.z + (Math.random() - 0.5) * 22 * scale
      );
      s.sprite.material.rotation = Math.random() * Math.PI * 2;
      s.sprite.visible = true;
    }
  }

  _spawnCoreFlash(center, color, scale = 1.0) {
    const f = this.flashPool[this.flashCursor];
    this.flashCursor = (this.flashCursor + 1) % this.maxFlashes;
    f.active = true;
    f.age = 0;
    f.maxAge = 0.42 + Math.random() * 0.14;
    f.peakScale = 34 * scale;
    f.sprite.position.copy(center);
    f.sprite.material.color.copy(color);
    f.sprite.material.rotation = Math.random() * Math.PI;
    f.sprite.visible = true;
  }

  _registerAmbientFlash(pos, col, energy) {
    this.lastFlashPos.copy(pos);
    this.lastFlashColor.copy(col);
    this.lastFlashEnergy = Math.max(this.lastFlashEnergy, energy);
    this.onCityFlash(pos, col, energy);
  }

  launchRocket(targetPos, opts = {}) {
    const type = opts.type || 'chrysanthemum';
    const scale = opts.scale || 1.38;
    const palette = opts.palette || 'kamuroGold';
    if (opts.instant) {
      this.detonate(targetPos, type, scale, palette, opts.facingQuat || null, !!opts.isDistant);
      return;
    }
    const start = opts.startPos
      ? opts.startPos.clone()
      : new THREE.Vector3(
          targetPos.x + (Math.random() - 0.5) * 24,
          WATER_Y + 4,
          targetPos.z + (Math.random() - 0.5) * 24
        );

    const pal = PYRO_PALETTES[palette] || PYRO_PALETTES.kamuroGold;
    // Keep ownership on the ray object so it follows compaction swaps.
    const tr = this._allocRay();
    tr.life = 1.0;
    tr.maxLife = (opts.flightTime || 0.74) + 0.78;
    tr.vx = 0; tr.vy = 0; tr.vz = 0;
    tr.drag = 1; tr.grav = 0;
    tr.width = (opts.isBeam2027 ? 0.62 : opts.isDistant ? 0.681 : 0.891) * (this.isMobile ? 1.15 : 1.0);
    tr.sparkRate = 0;
    tr.sampleInterval = 0.059;
    tr.sampleAcc = 0;
    tr.flickerSeed = Math.random() * 100;
    tr.cHead.copy(opts.isBeam2027 ? new THREE.Color(0xffffff) : pal.core);
    tr.cTail.copy(pal.tail);
    for (let n = 0; n < TRAIL_NODES; n++) {
      tr.hx[n] = start.x; tr.hy[n] = start.y; tr.hz[n] = start.z;
    }

    if (!opts.visualOnly && (!opts.isDistant || opts.isBeam2027)) {
      this.onLaunchAudio(start, !!opts.isBeam2027);
    }

    const rocket = {
      startPos: start.clone(),
      pos: start,
      target: targetPos.clone(),
      t: 0,
      dur: opts.flightTime || 0.74,
      type,
      scale,
      palette,
      visualOnly: !!opts.visualOnly,
      isDistant: !!opts.isDistant,
      facingQuat: opts.facingQuat || null,
      digitIndex: opts.digitIndex !== undefined ? opts.digitIndex : -1,
      isBeam2027: !!opts.isBeam2027,
      curveArcX: opts.curveArcX !== undefined ? opts.curveArcX : (Math.random() - 0.5) * 14,
      tailRay: tr,
      onDetonate: opts.onDetonate || null,
    };
    tr.owner = rocket;
    this.rockets.push(rocket);
  }

  detonate(center, type = 'chrysanthemum', scale = 1.38, paletteKey = 'kamuroGold', facingQuat = null, isDistant = false) {
    const pal = PYRO_PALETTES[paletteKey] || PYRO_PALETTES.kamuroGold;
    const densityMul = (isDistant ? 0.68 : 1.15) * this.densityScale;

    this._spawnCoreFlash(center, pal.core, scale * (type === 'shakuDama' ? 0.24 : isDistant ? 0.22 : 0.36));

    if (type !== 'shakuDama') {
      this._spawnSmokeCloud(center, pal.smoke, scale * (isDistant ? 0.95 : 1.05), isDistant ? 2 : 6);
    }
    if (!isDistant) this.onBoomAudio(center, scale, type);
    else this.onBoomAudio(center, scale * 0.45, type);
    this._registerAmbientFlash(center, pal.head, type === 'shakuDama' ? 0.38 : Math.min(0.65, (isDistant ? 0.34 : 0.54) * scale));

    const coreSparks = Math.floor((isDistant ? 130 : 310) * scale * densityMul);
    for (let i = 0; i < coreSparks; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const dx = r * Math.cos(th), dy = u, dz = r * Math.sin(th);
      const initR = (isDistant ? 6.5 + Math.random() * 7.5 : 2.6 + Math.random() * 4.5) * scale;
      const sp = (6 + Math.pow(Math.random(), 0.7) * 24) * scale;
      this._spawnSpark(
        center.x + dx * initR, center.y + dy * initR, center.z + dz * initR,
        dx * sp, dy * sp, dz * sp,
        pal.core, pal.tail,
        0.85 + Math.random() * 1.15,
        1.6 + Math.random() * 1.1,
        CORE
      );
    }

    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    if (type === 'chrysanthemum') {
      const outerRays = Math.floor(290 * Math.min(1.4, scale) * densityMul);
      const pistilPal = PYRO_PALETTES.titaniumWhite;

      for (let i = 0; i < outerRays; i++) {
        const y = 1 - (i / Math.max(1, outerRays - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = (2 * Math.PI * i) / goldenRatio + (Math.random() - 0.5) * 0.08;
        const dx = Math.cos(theta) * rad, dy = y, dz = Math.sin(theta) * rad;
        const sp = (48 + Math.random() * 5.5) * scale;
        this._spawnRay(
          center.x + dx * 2.8, center.y + dy * 2.8, center.z + dz * 2.8,
          dx * sp, dy * sp + 3.5, dz * sp,
          pal.head, pal.tail, 2.7 + Math.random() * 0.9,
          0.30 * Math.min(1.25, scale), 0.972, 8.6, 0.369, 0.037
        );
      }
      const innerSparks = Math.floor((isDistant ? 555 : 1176) * scale * densityMul);
      const innerInitR = isDistant ? 6.5 * scale : 3.2 * scale;
      for (let i = 0; i < innerSparks; i++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        const sp = (21 + Math.random() * 4.5) * scale;
        const dx = r * Math.cos(th), dz = r * Math.sin(th);
        this._spawnSpark(
          center.x + dx * innerInitR, center.y + u * innerInitR, center.z + dz * innerInitR,
          dx * sp, u * sp + 2.0, dz * sp,
          pistilPal.core, pistilPal.head, 2.2 + Math.random() * 1.1,
          1.65 + Math.random() * 1.05, PISTIL, i % 4 === 0 ? 1 : 0
        );
      }
    } else if (type === 'kamuroWillow') {
      const rayCount = Math.floor(295 * Math.min(1.4, scale) * densityMul);
      for (let i = 0; i < rayCount; i++) {
        const y = 1 - (i / Math.max(1, rayCount - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = (2 * Math.PI * i) / goldenRatio + (Math.random() - 0.5) * 0.14;
        const dx = Math.cos(theta) * rad, dy = y, dz = Math.sin(theta) * rad;
        const sp = (40 + Math.random() * 14) * scale;
        this._spawnRay(
          center.x + dx * 3, center.y + dy * 3, center.z + dz * 3,
          dx * sp, dy * sp + 6.5, dz * sp,
          pal.head, pal.tail, 3.8 + Math.random() * 1.4,
          0.333, 0.975, 12.88, 0.652, 0.046
        );
      }
      for (let i = 0; i < Math.floor(1300 * densityMul); i++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        const sp = (18 + Math.random() * 32) * scale;
        const dx = r * Math.cos(th), dz = r * Math.sin(th);
        this._spawnSpark(
          center.x + dx * 3.5, center.y + u * 3.5, center.z + dz * 3.5,
          dx * sp, u * sp + 5, dz * sp,
          pal.core, pal.tail, 3.0 + Math.random() * 1.9,
          1.55 + Math.random() * 1.15, WILLOW
        );
      }
    }
  }

  onResize(dprOverride = null) {
    this.ribbonMat.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
    this.sparkMat.uniforms.uPixelRatio.value = dprOverride !== null ? dprOverride : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.5);
  }

  update(elapsed, particleDt, rocketDt = particleDt, present = true) {
    this.ribbonMat.uniforms.uTime.value = elapsed;
    this.sparkMat.uniforms.uTime.value = elapsed;
    this.sparkMat.uniforms.uBokehBoost.value = THREE.MathUtils.lerp(
      this.sparkMat.uniforms.uBokehBoost.value,
      this.bokehBoost,
      Math.min(1, rocketDt * 6.0)
    );
    this.lastFlashEnergy = Math.max(0, this.lastFlashEnergy - rocketDt * 1.35);

    const dt = particleDt;
    const dt60 = dt * 60;

    // 1. Rising rockets (strictly 1.0x musical clock `rocketDt`)
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rk = this.rockets[i];
      rk.t += rocketDt;
      const p = Math.min(1, rk.t / rk.dur);
      const ease = p * (1.342 - 0.342 * p);
      const prevX = rk.pos.x, prevY = rk.pos.y, prevZ = rk.pos.z;

      rk.pos.lerpVectors(rk.startPos, rk.target, ease);
      if (rk.curveArcX) {
        rk.pos.x += Math.sin(p * Math.PI) * rk.curveArcX;
      }

      const tr = rk.tailRay;
      if (tr && tr.active) {
        tr.hx[0] = rk.pos.x; tr.hy[0] = rk.pos.y; tr.hz[0] = rk.pos.z;
        tr.sampleAcc += rocketDt;
        if (tr.sampleAcc >= tr.sampleInterval) {
          tr.sampleAcc -= tr.sampleInterval;
          for (let n = TRAIL_NODES - 1; n >= 1; n--) {
            tr.hx[n] = tr.hx[n - 1];
            tr.hy[n] = tr.hy[n - 1];
            tr.hz[n] = tr.hz[n - 1];
          }
        }
      }

      const pal = PYRO_PALETTES[rk.palette] || PYRO_PALETTES.kamuroGold;
      const sparkCount = rk.isBeam2027 ? (this.isMobile ? 4 : 6) : rk.isDistant ? 3 : 5;
      for (let k = 0; k < sparkCount; k++) {
        const f = k / sparkCount;
        const jitter = rk.isBeam2027 ? 0.65 : 0.85;
        this._spawnSpark(
          THREE.MathUtils.lerp(prevX, rk.pos.x, f) + (Math.random() - 0.5) * jitter,
          THREE.MathUtils.lerp(prevY, rk.pos.y, f) + (Math.random() - 0.5) * 0.5,
          THREE.MathUtils.lerp(prevZ, rk.pos.z, f) + (Math.random() - 0.5) * jitter,
          (Math.random() - 0.5) * 2.4,
          -5.2 - Math.random() * 4.0,
          (Math.random() - 0.5) * 2.4,
          rk.isBeam2027 ? new THREE.Color(0xffffff) : pal.core,
          pal.tail,
          rk.isBeam2027 ? 0.65 + Math.random() * 0.35 : 1.016 + Math.random() * 0.39,
          rk.isBeam2027 ? 2.8 + Math.random() * 1.1 : 2.0 + Math.random() * 0.8,
          LIFT
        );
      }

      if (p >= 1) {
        if (tr) tr.owner = null;
        if (!rk.visualOnly) {
          this.detonate(rk.target, rk.type, rk.scale, rk.palette, rk.facingQuat, rk.isDistant);
        }
        if (rk.onDetonate) rk.onDetonate();
        this.rockets.splice(i, 1);
      }
    }

    // 3. O(1) ACTIVE-COMPACTED CURVED GPU RIBBONS (only updates & draws `[0 .. activeRays - 1]`!)
    const vertsPerRay = TRAIL_NODES * 2;

    // Ray coefficients, unlike spark coefficients, have always used doubles.
    const bloom = Math.pow(.972, dt60), willow = Math.pow(.975, dt60);
    for (let i = this.activeRays - 1; i >= 0; i--) {
      const r = this.rays[i];
      r.life -= dt / r.maxLife;
      if (r.life <= 0) {
        r.active = false;
        r.life = 0;
        const lastIdx = --this.activeRays;
        if (i !== lastIdx) {
          // O(1) swap ray object references so live rays remain contiguous `[0 .. activeRays - 1]`!
          const moved = this.rays[lastIdx];
          this.rays[lastIdx] = r;
          this.rays[i] = moved;
          moved.staticDirty = true;
        }
        continue;
      }

      if (r.drag < 1.0) {
        const dr = r.drag === .972 ? bloom : r.drag === .975 ? willow : Math.pow(r.drag, dt60);
        r.vx *= dr;
        r.vy = r.vy * dr - r.grav * dt;
        r.vz *= dr;

        r.hx[0] += r.vx * dt;
        r.hy[0] += r.vy * dt;
        r.hz[0] += r.vz * dt;

        r.sampleAcc += dt;
        if (r.sampleAcc >= r.sampleInterval) {
          r.sampleAcc -= r.sampleInterval;
          for (let n = TRAIL_NODES - 1; n >= 1; n--) {
            r.hx[n] = r.hx[n - 1];
            r.hy[n] = r.hy[n - 1];
            r.hz[n] = r.hz[n - 1];
          }
          if (Math.random() < r.sparkRate && r.life > 0.16) {
            this._spawnSpark(
              r.hx[0] + (Math.random() - 0.5) * 0.25,
              r.hy[0] + (Math.random() - 0.5) * 0.25,
              r.hz[0] + (Math.random() - 0.5) * 0.25,
              r.vx * 0.14 + (Math.random() - 0.5) * 3.2,
              r.vy * 0.14 - 1.5 + (Math.random() - 0.5) * 2.0,
              r.vz * 0.14 + (Math.random() - 0.5) * 3.2,
              r.cHead, r.cTail,
              0.62 + Math.random() * 0.78, 1.7 + Math.random() * 1.4, TRACE
            );
          }
        }
      }
    }

    // Only transfer the final simulation substep to the GPU.
    if (present) {
    // Write ONLY active rays `[0 .. activeRays - 1]` to GPU buffers!
    const activeRayCount = this.activeRays;
    let rayDirtyMin = activeRayCount;
    let rayDirtyMax = -1;
    for (let i = 0; i < activeRayCount; i++) {
      const r = this.rays[i];
      const baseV = i * vertsPerRay;
      const writeStatic = r.staticDirty;
      let hR, hG, hB, tR, tG, tB;
      if (writeStatic) {
        r.staticDirty = false;
        if (i < rayDirtyMin) rayDirtyMin = i;
        if (i > rayDirtyMax) rayDirtyMax = i;
        hR = encode(r.cHead.r); hG = encode(r.cHead.g); hB = encode(r.cHead.b);
        tR = encode(r.cTail.r); tG = encode(r.cTail.g); tB = encode(r.cTail.b);
      }

      for (let n = 0; n < TRAIL_NODES; n++) {
        const px = r.hx[n], py = r.hy[n], pz = r.hz[n];
        const nextN = n < TRAIL_NODES - 1 ? n + 1 : n - 1;
        const nx = n < TRAIL_NODES - 1 ? r.hx[nextN] : px + (px - r.hx[nextN]);
        const ny = n < TRAIL_NODES - 1 ? r.hy[nextN] : py + (py - r.hy[nextN]);
        const nz = n < TRAIL_NODES - 1 ? r.hz[nextN] : pz + (pz - r.hz[nextN]);

        const vL = baseV + n * 2;
        const vR = vL + 1;
        const vL3 = vL * 3;
        const vR3 = vR * 3;

        this.rPos[vL3] = px; this.rPos[vL3 + 1] = py; this.rPos[vL3 + 2] = pz;
        this.rPos[vR3] = px; this.rPos[vR3 + 1] = py; this.rPos[vR3 + 2] = pz;
        this.rNext[vL3] = nx; this.rNext[vL3 + 1] = ny; this.rNext[vL3 + 2] = nz;
        this.rNext[vR3] = nx; this.rNext[vR3 + 1] = ny; this.rNext[vR3 + 2] = nz;
        this.rLife[vL] = r.life;
        this.rLife[vR] = r.life;

        if (writeStatic) {
          this.rWidth[vL] = r.width; this.rWidth[vR] = r.width;
          this.rSeed[vL] = r.flickerSeed; this.rSeed[vR] = r.flickerSeed;
          this.rColorHead[vL3] = hR; this.rColorHead[vL3 + 1] = hG; this.rColorHead[vL3 + 2] = hB;
          this.rColorHead[vR3] = hR; this.rColorHead[vR3 + 1] = hG; this.rColorHead[vR3 + 2] = hB;
          this.rColorTail[vL3] = tR; this.rColorTail[vL3 + 1] = tG; this.rColorTail[vL3 + 2] = tB;
          this.rColorTail[vR3] = tR; this.rColorTail[vR3 + 1] = tG; this.rColorTail[vR3 + 2] = tB;
        }
      }
    }

    const rGeo = this.ribbonMesh.geometry;
    rGeo.setDrawRange(0, activeRayCount * (TRAIL_NODES - 1) * 6);
    if (activeRayCount > 0) {
      const vCount = activeRayCount * vertsPerRay;
      uploadRange(rGeo.attributes.position, 0, vCount * 3);
      uploadRange(rGeo.attributes.aNext, 0, vCount * 3);
      uploadRange(rGeo.attributes.aLife, 0, vCount);
      if (rayDirtyMax >= rayDirtyMin) {
        const sV = rayDirtyMin * vertsPerRay;
        const cV = (rayDirtyMax - rayDirtyMin + 1) * vertsPerRay;
        uploadRange(rGeo.attributes.aWidth, sV, cV);
        uploadRange(rGeo.attributes.aColorHead, sV * 3, cV * 3);
        uploadRange(rGeo.attributes.aColorTail, sV * 3, cV * 3);
        uploadRange(rGeo.attributes.aSeed, sV, cV);
      }
    }

    }
    // 4. O(1) ACTIVE-COMPACTED SPARK FIELD (only updates, uploads & draws `[0 .. activeSparks - 1]`!)
    const damping = this.damping;
    for (let j = 0; j < drag.length; j++) damping[j] = Math.pow(drag[j], dt60);
    let spDirtyMin = this._sparkStaticMin;
    let spDirtyMax = this._sparkStaticMax;
    for (let i = this.activeSparks - 1; i >= 0; i--) {
      this.sLife[i] -= dt / this.sMaxLife[i];
      if (this.sLife[i] <= 0) {
        const last = --this.activeSparks;
        if (i !== last) {
          const i3 = i * 3;
          const l3 = last * 3;
          this.sPos[i3] = this.sPos[l3]; this.sPos[i3 + 1] = this.sPos[l3 + 1]; this.sPos[i3 + 2] = this.sPos[l3 + 2];
          this.sVel[i3] = this.sVel[l3]; this.sVel[i3 + 1] = this.sVel[l3 + 1]; this.sVel[i3 + 2] = this.sVel[l3 + 2];
          this.sCol[i3] = this.sCol[l3]; this.sCol[i3 + 1] = this.sCol[l3 + 1]; this.sCol[i3 + 2] = this.sCol[l3 + 2];
          this.sColEnd[i3] = this.sColEnd[l3]; this.sColEnd[i3 + 1] = this.sColEnd[l3 + 1]; this.sColEnd[i3 + 2] = this.sColEnd[l3 + 2];
          this.sLife[i] = this.sLife[last];
          this.sMaxLife[i] = this.sMaxLife[last];
          this.sSize[i] = this.sSize[last];
          this.sKind[i] = this.sKind[last];
          this.sSeed[i] = this.sSeed[last];
          this.sStrobe[i] = this.sStrobe[last];
          if (spDirtyMax < 0) {
            spDirtyMin = i;
            spDirtyMax = i;
          } else {
            if (i < spDirtyMin) spDirtyMin = i;
            if (i > spDirtyMax) spDirtyMax = i;
          }
        }
        continue;
      }

      const i3 = i * 3;
      const kind = this.sKind[i], dr = damping[kind];
      this.sVel[i3] *= dr;
      this.sVel[i3 + 1] = this.sVel[i3 + 1] * dr - gravity[kind] * dt;
      this.sVel[i3 + 2] *= dr;
      this.sPos[i3] += this.sVel[i3] * dt;
      this.sPos[i3 + 1] += this.sVel[i3 + 1] * dt;
      this.sPos[i3 + 2] += this.sVel[i3 + 2] * dt;
    }

    if (present) {
    const sCount = this.activeSparks;
    const sg = this.sparkPoints.geometry;
    sg.setDrawRange(0, sCount);
    if (sCount > 0) {
      uploadRange(sg.attributes.position, 0, sCount * 3);
      uploadRange(sg.attributes.aLife, 0, sCount);
      if (spDirtyMax >= spDirtyMin && spDirtyMin < sCount) {
        const clampedMax = Math.min(spDirtyMax, sCount - 1);
        const span = clampedMax - spDirtyMin + 1;
        uploadRange(sg.attributes.aCol, spDirtyMin * 3, span * 3);
        uploadRange(sg.attributes.aColEnd, spDirtyMin * 3, span * 3);
        uploadRange(sg.attributes.aSize, spDirtyMin, span);
        uploadRange(sg.attributes.aSeed, spDirtyMin, span);
        uploadRange(sg.attributes.aStrobe, spDirtyMin, span);
      }
    }
    this._sparkStaticMin = 0;
    this._sparkStaticMax = -1;
    } else {
      this._sparkStaticMin = spDirtyMin;
      this._sparkStaticMax = spDirtyMax;
    }

    // 5. Restored Lush, Warmly Re-Illuminated Volumetric Smoke Plumes!
    for (let i = 0; i < this.maxSmoke; i++) {
      const s = this.smokePool[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.sprite.visible = false;
        continue;
      }
      const p = s.age / s.maxAge;
      s.sprite.position.x += s.vx * dt;
      s.sprite.position.y += s.vy * dt;
      s.sprite.position.z += s.vz * dt;
      const sc = s.baseScale + s.growRate * Math.pow(s.age, 0.82);
      s.sprite.scale.set(sc, sc, 1);
      s.sprite.material.rotation += s.rotSpeed * dt;

      // Illuminated by its own burst AND dynamically re-lit by nearby new firework detonations!
      const selfLit = Math.exp(-s.age * 0.65);
      let reLit = 0;
      if (this.lastFlashEnergy > 0.05) {
        const dFlash = s.sprite.position.distanceTo(this.lastFlashPos);
        reLit = Math.max(0, 1 - dFlash / 260) * this.lastFlashEnergy * 0.72;
      }
      const totalLit = Math.min(1.0, selfLit + reLit);
      const rCol = THREE.MathUtils.lerp(s.litColor.r, this.lastFlashColor.r, reLit * 0.55);
      const gCol = THREE.MathUtils.lerp(s.litColor.g, this.lastFlashColor.g, reLit * 0.55);
      const bCol = THREE.MathUtils.lerp(s.litColor.b, this.lastFlashColor.b, reLit * 0.55);

      s.sprite.material.color.setRGB(
        THREE.MathUtils.lerp(0.28, rCol * 1.04, totalLit),
        THREE.MathUtils.lerp(0.24, gCol * 0.94, totalLit),
        THREE.MathUtils.lerp(0.30, bCol * 0.88, totalLit)
      );
      s.sprite.material.opacity = Math.min(1, s.age / 0.14) * Math.pow(1 - p, 1.18) * (0.138 + 0.123 * totalLit);
    }

    // 6. Core flashes
    for (let i = 0; i < this.maxFlashes; i++) {
      const f = this.flashPool[i];
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.maxAge) {
        f.active = false;
        f.sprite.visible = false;
        continue;
      }
      const p = f.age / f.maxAge;
      const pulse = Math.sin(Math.min(1, p * 4.5) * Math.PI * 0.5) * Math.pow(1 - p, 2.2);
      f.sprite.scale.setScalar(f.peakScale * (0.35 + 0.80 * Math.pow(p, 0.35)));
      f.sprite.material.opacity = pulse * 0.364;
    }
  }
}
