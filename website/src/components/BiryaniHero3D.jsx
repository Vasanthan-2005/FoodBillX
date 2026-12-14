import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function createSoftRadialTexture(innerColor, outerColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

export const BiryaniHero3D = ({ className = '' }) => {
  const containerRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 290;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 2.35, 5.25);
    camera.lookAt(0, 0.25, 0);

    // Three-point culinary lighting (saffron key, golden rim, earthy fill)
    const ambient = new THREE.AmbientLight('#4a3525', 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffb347', 2.6);
    keyLight.position.set(3.5, 5.0, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#ff6d00', 4.5, 14);
    rimLight.position.set(-2.6, 2.2, -2.5);
    scene.add(rimLight);

    const goldenFill = new THREE.PointLight('#fbbf24', 2.4, 12);
    goldenFill.position.set(2.2, 1.2, 2.5);
    scene.add(goldenFill);

    const rootGroup = new THREE.Group();
    rootGroup.position.y = -0.35;
    scene.add(rootGroup);

    // 1. Artisanal Brass & Terracotta Biryani Handi Bowl
    const lathePoints = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.95, 0.0),
      new THREE.Vector2(1.42, 0.28),
      new THREE.Vector2(1.62, 0.72),
      new THREE.Vector2(1.46, 1.08),
      new THREE.Vector2(1.56, 1.18),
      new THREE.Vector2(1.42, 1.24),
      new THREE.Vector2(1.32, 1.06),
      new THREE.Vector2(1.26, 0.65),
      new THREE.Vector2(0.01, 0.42),
    ];
    const handiGeo = new THREE.LatheGeometry(lathePoints, 48);
    const handiMat = new THREE.MeshStandardMaterial({
      color: '#4e2715',
      metalness: 0.48,
      roughness: 0.36,
    });
    const handiMesh = new THREE.Mesh(handiGeo, handiMat);
    rootGroup.add(handiMesh);

    // Brushed Golden Brass Trim Rim
    const rimGeo = new THREE.TorusGeometry(1.49, 0.055, 16, 64);
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      metalness: 0.85,
      roughness: 0.22,
    });
    const rimMesh = new THREE.Mesh(rimGeo, brassMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 1.19;
    rootGroup.add(rimMesh);

    // Dual Side Handi Handles
    [-1, 1].forEach((side) => {
      const handleGeo = new THREE.TorusGeometry(0.19, 0.04, 12, 24, Math.PI);
      const handle = new THREE.Mesh(handleGeo, brassMat);
      handle.position.set(side * 1.56, 0.78, 0);
      handle.rotation.z = side * -Math.PI / 2;
      rootGroup.add(handle);
    });

    // Dark Polished Stone Serving Plinth below Handi
    const baseGeo = new THREE.CylinderGeometry(1.78, 1.9, 0.14, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#1b1713',
      metalness: 0.2,
      roughness: 0.65,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.09;
    rootGroup.add(baseMesh);

    // 2. Steaming Aromatic Basmati Rice Mound
    const moundGeo = new THREE.SphereGeometry(1.24, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const moundPos = moundGeo.attributes.position;
    for (let i = 0; i < moundPos.count; i++) {
      const px = moundPos.getX(i);
      const py = moundPos.getY(i);
      const pz = moundPos.getZ(i);
      const ripple = Math.sin(px * 6) * Math.cos(pz * 6) * 0.045;
      moundPos.setY(i, py * 0.68 + ripple);
    }
    moundGeo.computeVertexNormals();
    const moundMat = new THREE.MeshStandardMaterial({
      color: '#f5b041',
      roughness: 0.72,
      metalness: 0.05,
    });
    const moundMesh = new THREE.Mesh(moundGeo, moundMat);
    moundMesh.position.y = 0.88;
    rootGroup.add(moundMesh);

    // 320 Individual Instanced Saffron & Cream Basmati Grains
    const grainGeo = new THREE.CapsuleGeometry(0.022, 0.085, 4, 8);
    const grainMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.52,
      metalness: 0.05,
    });
    const grainCount = 300;
    const grainInst = new THREE.InstancedMesh(grainGeo, grainMat, grainCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const grainPalette = ['#faf3e0', '#f59e0b', '#fbbf24', '#f97316', '#f3e2c7'];

    for (let i = 0; i < grainCount; i++) {
      const r = Math.sqrt(Math.random()) * 1.18;
      const theta = Math.random() * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const h = Math.sqrt(Math.max(0.04, 1.24 * 1.24 - r * r)) * 0.68;

      dummy.position.set(x, 0.89 + h, z);
      dummy.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      dummy.scale.setScalar(0.85 + Math.random() * 0.45);
      dummy.updateMatrix();
      grainInst.setMatrixAt(i, dummy.matrix);

      color.set(grainPalette[i % grainPalette.length]);
      grainInst.setColorAt(i, color);
    }
    grainInst.instanceMatrix.needsUpdate = true;
    if (grainInst.instanceColor) grainInst.instanceColor.needsUpdate = true;
    rootGroup.add(grainInst);

    // Roasted Spices, Mint Leaves & Saffron Garnish on Top
    const garnishGroup = new THREE.Group();
    const spicePieces = [
      { pos: [0.35, 1.62, 0.25], color: '#5c2d16', scale: [0.16, 0.12, 0.16] },
      { pos: [-0.42, 1.56, 0.18], color: '#78350f', scale: [0.18, 0.11, 0.14] },
      { pos: [0.08, 1.68, -0.28], color: '#6b2f15', scale: [0.15, 0.12, 0.15] },
      { pos: [-0.12, 1.73, 0.12], color: '#16a34a', scale: [0.14, 0.03, 0.07] },
      { pos: [0.22, 1.69, 0.05], color: '#15803d', scale: [0.12, 0.03, 0.06] },
      { pos: [0.0, 1.75, 0.0], color: '#dc2626', scale: [0.06, 0.04, 0.06] },
    ];
    spicePieces.forEach((sp, idx) => {
      const geo = new THREE.DodecahedronGeometry(1, 0);
      const mat = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.45 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...sp.pos);
      mesh.scale.set(...sp.scale);
      mesh.rotation.set(idx * 0.4, idx * 0.7, 0);
      garnishGroup.add(mesh);
    });
    rootGroup.add(garnishGroup);

    // 3. Soft Volumetric Rising Steam Wisps
    const steamTex = createSoftRadialTexture('rgba(255,248,232,0.42)', 'rgba(249,175,90,0.08)');
    const steamGroup = new THREE.Group();
    const steamParticles = [];
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.SpriteMaterial({
        map: steamTex,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const p = {
        sprite,
        age: Math.random(),
        speed: 0.16 + Math.random() * 0.14,
        radius: 0.18 + Math.random() * 0.68,
        angle: Math.random() * Math.PI * 2,
      };
      steamParticles.push(p);
      steamGroup.add(sprite);
    }
    rootGroup.add(steamGroup);

    // 4. Floating Golden Spice / Saffron Sparkles Around Bowl
    const emberTex = createSoftRadialTexture('rgba(251,191,36,0.95)', 'rgba(249,115,22,0.3)');
    const spiceEmbers = [];
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.SpriteMaterial({
        map: emberTex,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const orbitR = 1.65 + Math.random() * 0.85;
      const theta = Math.random() * Math.PI * 2;
      const baseY = 0.4 + Math.random() * 1.4;
      sprite.scale.setScalar(0.07 + Math.random() * 0.08);
      spiceEmbers.push({
        sprite,
        orbitR,
        theta,
        speed: (Math.random() > 0.5 ? 1 : -1) * (0.15 + Math.random() * 0.25),
        baseY,
        phase: Math.random() * Math.PI * 2,
      });
      rootGroup.add(sprite);
    }

    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 290;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId;

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      if (!isVisible) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!prefersReduced) {
        rootGroup.rotation.y += dt * 0.24;
        const targetRotX = pointerY * 0.14;
        const targetRotZ = -pointerX * 0.08;
        rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.06;
        rootGroup.rotation.z += (targetRotZ - rootGroup.rotation.z) * 0.06;
      }

      // Animate rising biryani steam wisps
      for (const p of steamParticles) {
        p.age = (p.age + dt * p.speed) % 1;
        const y = 1.48 + p.age * 1.45;
        const drift = Math.sin(elapsed * 1.2 + p.angle) * 0.14 * p.age;
        p.sprite.position.set(
          Math.cos(p.angle) * p.radius * (0.4 + p.age * 0.65) + drift,
          y,
          Math.sin(p.angle) * p.radius * (0.4 + p.age * 0.65)
        );
        const s = 0.42 + p.age * 0.85;
        p.sprite.scale.set(s, s * 1.15, 1);
        p.sprite.material.opacity = Math.sin(p.age * Math.PI) * 0.42;
      }

      // Animate floating saffron spice glow particles
      for (const em of spiceEmbers) {
        em.theta += dt * em.speed;
        const floatY = Math.sin(elapsed * 1.4 + em.phase) * 0.16;
        em.sprite.position.set(
          Math.cos(em.theta) * em.orbitR,
          em.baseY + floatY,
          Math.sin(em.theta) * em.orbitR
        );
        em.sprite.material.opacity = 0.45 + 0.35 * Math.sin(elapsed * 2 + em.phase);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      if (frameId) window.cancelAnimationFrame(frameId);
      renderer.dispose();
      steamTex.dispose();
      emberTex.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <div className="w-44 h-44 rounded-full bg-gradient-to-tr from-[#3E2723] via-[#EA580C] to-[#FBBF24] p-1 shadow-saffron flex items-center justify-center">
          <div className="w-full h-full rounded-full bg-[#14110E] flex flex-col items-center justify-center text-center p-4">
            <span className="text-3xl">🍲</span>
            <span className="text-xs font-bold text-[#FAF3E0] mt-2">Royal Dum Handi</span>
          </div>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className={`w-full h-full min-h-[260px] ${className}`} />;
};
