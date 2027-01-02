import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const ThreeCanvas = ({ variant = 'ambient', className = '' }) => {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Scene, Camera, Renderer
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.z = variant === 'auth' ? 24 : 30;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0); // Transparent background
      container.appendChild(renderer.domElement);
    } catch (err) {
      console.warn("WebGL not supported or initialization failed, gracefully omitting 3D canvas:", err);
      return;
    }

    // 2. Objects based on variant
    const group = new THREE.Group();
    scene.add(group);

    // Particles Constellation
    const particleCount = variant === 'auth' ? 140 : variant === 'hero3D' ? 220 : 80;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const color1 = new THREE.Color(variant === 'hero3D' ? 0x2563eb : variant === 'auth' ? 0x6366f1 : 0x8b5cf6);
    const color2 = new THREE.Color(variant === 'hero3D' ? 0x06b6d4 : variant === 'auth' ? 0xa855f7 : 0x06b6d4);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 65;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 55;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 45;

      const mixedColor = color1.clone().lerp(color2, Math.random());
      colors[i * 3] = mixedColor.r;
      colors[i * 3 + 1] = mixedColor.g;
      colors[i * 3 + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMaterial = new THREE.PointsMaterial({
      size: variant === 'hero3D' ? 0.75 : variant === 'auth' ? 0.7 : 0.5,
      vertexColors: true,
      transparent: true,
      opacity: variant === 'hero3D' ? 0.8 : variant === 'auth' ? 0.75 : 0.45,
      blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(geometry, particleMaterial);
    group.add(particles);

    // 3D Objects for hero3D, auth, and faceMesh
    let icosahedron, torusKnot, scanRing, landmarkPointsGroup;
    let authLeftCluster = null;
    let authRightCluster = null;

    if (variant === 'hero3D' || variant === 'faceMesh') {
      // 3D Polygonal Biometric Face-like Wireframe Sphere / Head abstraction
      const headGeo = new THREE.IcosahedronGeometry(variant === 'hero3D' ? 8.5 : 6.5, 2);
      const headMat = new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
        roughness: 0.2,
        metalness: 0.8
      });
      icosahedron = new THREE.Mesh(headGeo, headMat);
      icosahedron.position.set(variant === 'hero3D' ? 10 : 0, 1, -2);
      group.add(icosahedron);

      // Inner pulsating holographic core
      const coreGeo = new THREE.OctahedronGeometry(variant === 'hero3D' ? 5 : 4, 1);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        wireframe: true,
        transparent: true,
        opacity: 0.5
      });
      const innerCore = new THREE.Mesh(coreGeo, coreMat);
      icosahedron.add(innerCore);

      // 3D Biometric Landmarks (glowing nodes representing 128-d face coordinates)
      landmarkPointsGroup = new THREE.Group();
      const dotGeo = new THREE.SphereGeometry(0.18, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      // Generate facial landmark cluster on forward hemisphere
      const landmarkPositions = [
        [0, 2.8, 8.2],      // Forehead
        [-2.2, 1.4, 7.8],   // Left Eye
        [2.2, 1.4, 7.8],    // Right Eye
        [0, 0.2, 8.4],      // Nose Bridge
        [0, -1.2, 8.2],     // Nose Tip
        [-2.0, -2.6, 7.5],  // Left Mouth Corner
        [2.0, -2.6, 7.5],   // Right Mouth Corner
        [0, -2.8, 8.0],     // Lip Center
        [0, -4.6, 7.2],     // Chin
        [-4.2, -0.4, 6.5],  // Left Cheek
        [4.2, -0.4, 6.5],   // Right Cheek
        [-3.6, 2.2, 6.8],   // Left Brow
        [3.6, 2.2, 6.8]     // Right Brow
      ];

      landmarkPositions.forEach(pos => {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(pos[0], pos[1], pos[2]);
        landmarkPointsGroup.add(dot);
      });
      icosahedron.add(landmarkPointsGroup);

      // Dual Scanning Radar Rings
      const ringGeo1 = new THREE.TorusGeometry(11, 0.07, 16, 120);
      const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 });
      torusKnot = new THREE.Mesh(ringGeo1, ringMat1);
      torusKnot.rotation.x = Math.PI / 3;
      icosahedron.add(torusKnot);

      const ringGeo2 = new THREE.TorusGeometry(12.5, 0.05, 16, 120);
      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.35 });
      scanRing = new THREE.Mesh(ringGeo2, ringMat2);
      scanRing.rotation.y = Math.PI / 4;
      icosahedron.add(scanRing);

      // Add soft directional light to enhance 3D depth
      const dirLight = new THREE.DirectionalLight(0x60a5fa, 1.5);
      dirLight.position.set(10, 20, 20);
      scene.add(dirLight);

      const ambientLight = new THREE.AmbientLight(0x1e293b, 1.2);
      scene.add(ambientLight);

    } else if (variant === 'auth') {
      const createAuthCluster = ({
        outerColor,
        innerColor,
        ringColor1,
        ringColor2,
        xPos,
        yPos,
      }) => {
        const cluster = new THREE.Group();
        cluster.position.set(xPos, yPos, -4);

        const icoGeo = new THREE.IcosahedronGeometry(6.2, 1);
        const icoMat = new THREE.MeshBasicMaterial({
          color: outerColor,
          wireframe: true,
          transparent: true,
          opacity: 0.34,
        });
        const outerMesh = new THREE.Mesh(icoGeo, icoMat);
        cluster.add(outerMesh);

        const innerGeo = new THREE.OctahedronGeometry(3.4, 0);
        const innerMat = new THREE.MeshBasicMaterial({
          color: innerColor,
          wireframe: true,
          transparent: true,
          opacity: 0.48,
        });
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);
        cluster.add(innerMesh);

        const ringGeo1 = new THREE.TorusGeometry(8.8, 0.08, 16, 100);
        const ringMat1 = new THREE.MeshBasicMaterial({
          color: ringColor1,
          transparent: true,
          opacity: 0.42,
        });
        const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
        ring1.rotation.x = Math.PI / 3;
        cluster.add(ring1);

        const ringGeo2 = new THREE.TorusGeometry(10.2, 0.05, 16, 100);
        const ringMat2 = new THREE.MeshBasicMaterial({
          color: ringColor2,
          transparent: true,
          opacity: 0.3,
        });
        const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
        ring2.rotation.y = Math.PI / 4;
        cluster.add(ring2);

        cluster.userData = { outerMesh, innerMesh, ring1, ring2, baseX: xPos, baseY: yPos };
        scene.add(cluster);
        return cluster;
      };

      const sideOffset = width / height < 1.1 ? 9.5 : 14.5;
      authLeftCluster = createAuthCluster({
        outerColor: 0x38bdf8,
        innerColor: 0x8b5cf6,
        ringColor1: 0xa855f7,
        ringColor2: 0x06b6d4,
        xPos: -sideOffset,
        yPos: -1.2,
      });

      authRightCluster = createAuthCluster({
        outerColor: 0x6366f1,
        innerColor: 0xa855f7,
        ringColor1: 0x38bdf8,
        ringColor2: 0x10b981,
        xPos: sideOffset,
        yPos: 1.2,
      });
    }

    // 3. Mouse Tracking with Smooth Lerp
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const onMouseMove = (event) => {
      const windowHalfX = window.innerWidth / 2;
      const windowHalfY = window.innerHeight / 2;
      mouseX = (event.clientX - windowHalfX) * 0.0008;
      mouseY = (event.clientY - windowHalfY) * 0.0008;
    };

    window.addEventListener('mousemove', onMouseMove);

    // 4. Resize Handling
    const onResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || window.innerWidth;
      const newHeight = container.clientHeight || window.innerHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
      const sideOffset = newWidth / newHeight < 1.1 ? 9.5 : 14.5;
      if (authLeftCluster) authLeftCluster.userData.baseX = -sideOffset;
      if (authRightCluster) authRightCluster.userData.baseX = sideOffset;
    };

    window.addEventListener('resize', onResize);

    // 5. Animation Loop
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse damping
      targetX += (mouseX - targetX) * 0.05;
      targetY += (mouseY - targetY) * 0.05;

      group.rotation.y = targetX * 0.8 + elapsedTime * 0.04;
      group.rotation.x = targetY * 0.8 + Math.sin(elapsedTime * 0.1) * 0.05;

      if (icosahedron) {
        icosahedron.rotation.x += 0.006;
        icosahedron.rotation.y += 0.009;
      }
      if (torusKnot) {
        torusKnot.rotation.z += 0.012;
      }
      if (scanRing) {
        scanRing.rotation.x += 0.008;
        scanRing.rotation.y += 0.014;
      }

      if (authLeftCluster) {
        const { outerMesh, innerMesh, ring1, ring2, baseX, baseY } = authLeftCluster.userData;
        outerMesh.rotation.x -= 0.005;
        outerMesh.rotation.y -= 0.008;
        innerMesh.rotation.x += 0.01;
        innerMesh.rotation.y += 0.007;
        ring1.rotation.z -= 0.011;
        ring2.rotation.x += 0.008;
        ring2.rotation.y -= 0.01;
        authLeftCluster.position.x = baseX + targetX * 1.4;
        authLeftCluster.position.y = baseY + Math.cos(elapsedTime * 0.9) * 0.9 - targetY * 1.4;
      }

      if (authRightCluster) {
        const { outerMesh, innerMesh, ring1, ring2, baseX, baseY } = authRightCluster.userData;
        outerMesh.rotation.x += 0.005;
        outerMesh.rotation.y += 0.008;
        innerMesh.rotation.x -= 0.01;
        innerMesh.rotation.y -= 0.007;
        ring1.rotation.z += 0.011;
        ring2.rotation.x -= 0.008;
        ring2.rotation.y += 0.01;
        authRightCluster.position.x = baseX + targetX * 1.4;
        authRightCluster.position.y = baseY + Math.sin(elapsedTime * 0.9) * 0.9 - targetY * 1.4;
      }

      renderer.render(scene, camera);
    };

    animate();

    // 6. Cleanup
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(animationFrameId);
      if (renderer) {
        if (container && renderer.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
      geometry?.dispose();
      particleMaterial?.dispose();
    };
  }, [variant]);

  return (
    <div
      ref={mountRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    />
  );
};
