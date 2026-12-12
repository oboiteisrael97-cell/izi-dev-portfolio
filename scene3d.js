// Interactive 3D Hero Centerpiece for IZI DEV
// Uses Three.js via importmap with automatic high-craft 2D Canvas 3D-projection fallback.

const canvas = document.getElementById('heroCanvas3D');
const toggleStructureBtn = document.getElementById('toggle3dStructure');

if (canvas) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const initThreeScene = async () => {
    const THREE = await import('three');
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

    // Software WebGL probe per Three.js production directive
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.25, 7.6);

    // Procedural studio reflection environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Three-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1221, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4.5, 6, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    rimLight.position.set(-5, -2.5, -4);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0x2563eb, 4.5, 18, 1.6);
    accentPoint.position.set(2.4, -1.8, 3.2);
    scene.add(accentPoint);

    // Composite 8-part procedural architectural assembly ("Digital Experience Core")
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Materials with contrasting roughness & metalness (>= 0.25 delta)
    const titaniumDarkMat = new THREE.MeshStandardMaterial({
      color: 0x0f1b33,
      metalness: 0.88,
      roughness: 0.22,
    });

    const cobaltAlloyMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      metalness: 0.55,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });

    const crystalCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      metalness: 0.1,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.92,
      ior: 1.55,
      thickness: 1.2,
      clearcoat: 1.0,
    });

    const brushedSilverMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.28,
    });

    const matteSlateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.2,
      roughness: 0.65,
    });

    // 1. Primary beveled octagonal architectural housing
    const octShape = new THREE.Shape();
    const octRadius = 1.08;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * octRadius;
      const y = Math.sin(a) * octRadius;
      if (i === 0) octShape.moveTo(x, y);
      else octShape.lineTo(x, y);
    }
    octShape.closePath();

    const holePath = new THREE.Path();
    const holeRadius = 0.66;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * holeRadius;
      const y = Math.sin(a) * holeRadius;
      if (i === 0) holePath.moveTo(x, y);
      else holePath.lineTo(x, y);
    }
    holePath.closePath();
    octShape.holes.push(holePath);

    const frameGeo = new THREE.ExtrudeGeometry(octShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    frameGeo.center();
    const primaryFrame = new THREE.Mesh(frameGeo, titaniumDarkMat);
    rootGroup.add(primaryFrame);

    // 2. Inner crystalline core polyhedron
    const coreGeo = new THREE.IcosahedronGeometry(0.56, 0);
    const coreCrystal = new THREE.Mesh(coreGeo, crystalCoreMat);
    rootGroup.add(coreCrystal);

    // 3. Precision wireframe cage around core
    const cageGeo = new THREE.IcosahedronGeometry(0.76, 1);
    const cageEdges = new THREE.EdgesGeometry(cageGeo);
    const cageMat = new THREE.LineBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.55,
    });
    const coreCage = new THREE.LineSegments(cageEdges, cageMat);
    rootGroup.add(coreCage);

    // 4. Outer precision gyroscope ring
    const ringGeo = new THREE.TorusGeometry(1.72, 0.036, 16, 84);
    const outerRing = new THREE.Mesh(ringGeo, brushedSilverMat);
    outerRing.rotation.x = Math.PI * 0.34;
    outerRing.rotation.y = Math.PI * 0.14;
    rootGroup.add(outerRing);

    // 5. Secondary tilted cobalt orbital ring
    const innerRingGeo = new THREE.TorusGeometry(1.42, 0.028, 16, 72);
    const innerRing = new THREE.Mesh(innerRingGeo, cobaltAlloyMat);
    innerRing.rotation.x = -Math.PI * 0.28;
    innerRing.rotation.z = Math.PI * 0.22;
    rootGroup.add(innerRing);

    // 6-8. Three articulated floating interface planes (beveled UI slabs)
    const createPlate = (w, h, d) => {
      const s = new THREE.Shape();
      const hw = w / 2;
      const hh = h / 2;
      const r = 0.08;
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.quadraticCurveTo(hw, -hh, hw, -hh + r);
      s.lineTo(hw, hh - r);
      s.quadraticCurveTo(hw, hh, hw - r, hh);
      s.lineTo(-hw + r, hh);
      s.quadraticCurveTo(-hw, hh, -hw, hh - r);
      s.lineTo(-hw, -hh + r);
      s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      g.center();
      return g;
    };

    const platePrimaryGeo = createPlate(1.05, 0.68, 0.05);
    const plateSecondaryGeo = createPlate(0.76, 0.5, 0.04);

    const plateA = new THREE.Group();
    const plateAMesh = new THREE.Mesh(platePrimaryGeo, matteSlateMat);
    const plateAStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.09, 0.07),
      cobaltAlloyMat
    );
    plateAStrip.position.set(-0.06, 0.16, 0.02);
    plateA.add(plateAMesh, plateAStrip);
    plateA.position.set(1.45, 0.72, 0.62);
    plateA.rotation.set(-0.18, -0.45, 0.08);
    rootGroup.add(plateA);

    const plateB = new THREE.Group();
    const plateBMesh = new THREE.Mesh(plateSecondaryGeo, titaniumDarkMat);
    const plateBBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.07, 0.06),
      brushedSilverMat
    );
    plateBBar.position.set(0, -0.06, 0.02);
    plateB.add(plateBMesh, plateBBar);
    plateB.position.set(-1.52, -0.62, 0.48);
    plateB.rotation.set(0.22, 0.48, -0.1);
    rootGroup.add(plateB);

    const plateC = new THREE.Group();
    const plateCMesh = new THREE.Mesh(plateSecondaryGeo, cobaltAlloyMat);
    plateC.add(plateCMesh);
    plateC.position.set(-1.28, 0.95, -0.52);
    plateC.rotation.set(0.15, 0.36, 0.12);
    rootGroup.add(plateC);

    // Instanced spatial lattice nodes (36 nodes)
    const nodeGeo = new THREE.OctahedronGeometry(0.042, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      metalness: 0.4,
      roughness: 0.3,
    });
    const nodeCount = 36;
    const nodeInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const dummy = new THREE.Object3D();
    const baseNodePositions = [];
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 2.25 + (i % 3) * 0.24;
      const x = rad * Math.sin(phi) * Math.cos(theta);
      const y = rad * Math.cos(phi) * 0.75;
      const z = rad * Math.sin(phi) * Math.sin(theta);
      baseNodePositions.push({ x, y, z, scale: 0.75 + (i % 4) * 0.15 });
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(0.75 + (i % 4) * 0.15);
      dummy.updateMatrix();
      nodeInstanced.setMatrixAt(i, dummy.matrix);
    }
    nodeInstanced.instanceMatrix.needsUpdate = true;
    nodeInstanced.computeBoundingSphere();
    rootGroup.add(nodeInstanced);

    // Store base positions for exploded-layer inspection toggle
    const layerTargets = [
      { obj: primaryFrame, base: new THREE.Vector3(0, 0, 0), explode: new THREE.Vector3(0, 0, -0.45) },
      { obj: coreCrystal, base: new THREE.Vector3(0, 0, 0), explode: new THREE.Vector3(0, 0, 0.55) },
      { obj: coreCage, base: new THREE.Vector3(0, 0, 0), explode: new THREE.Vector3(0, 0, 0.2) },
      { obj: plateA, base: new THREE.Vector3(1.45, 0.72, 0.62), explode: new THREE.Vector3(1.92, 0.98, 0.95) },
      { obj: plateB, base: new THREE.Vector3(-1.52, -0.62, 0.48), explode: new THREE.Vector3(-1.98, -0.88, 0.88) },
      { obj: plateC, base: new THREE.Vector3(-1.28, 0.95, -0.52), explode: new THREE.Vector3(-1.72, 1.25, -0.78) },
    ];

    let isExploded = false;
    let explodeMix = 0;

    // Pointer / Touch parallax targets
    let targetRotX = 0.08;
    let targetRotY = -0.18;
    let pointerActive = false;

    const updatePointer = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = THREE.MathUtils.clamp(nx * 0.42, -0.55, 0.55);
      targetRotX = THREE.MathUtils.clamp(ny * 0.28, -0.35, 0.35);
      pointerActive = true;
    };

    const heroSection = document.getElementById('home');
    if (heroSection) {
      heroSection.addEventListener('pointermove', (e) => {
        updatePointer(e.clientX, e.clientY);
      }, { passive: true });
      heroSection.addEventListener('pointerleave', () => {
        pointerActive = false;
      }, { passive: true });
    }

    canvas.addEventListener('click', () => {
      isExploded = !isExploded;
      if (toggleStructureBtn) {
        toggleStructureBtn.setAttribute('aria-pressed', String(isExploded));
        toggleStructureBtn.textContent = isExploded ? 'Assemble Structure' : 'Inspect Layers';
      }
      if (prefersReducedMotion) requestRender();
    });

    if (toggleStructureBtn) {
      toggleStructureBtn.addEventListener('click', () => {
        isExploded = !isExploded;
        toggleStructureBtn.setAttribute('aria-pressed', String(isExploded));
        toggleStructureBtn.textContent = isExploded ? 'Assemble Structure' : 'Inspect Layers';
        if (prefersReducedMotion) requestRender();
      });
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const width = Math.max(parent.clientWidth, 260);
      const height = Math.max(parent.clientHeight, 260);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      // Adjust camera distance slightly on narrow viewports so full sculpture fits cleanly
      camera.position.z = width < 440 ? 9.2 : 7.6;
    };

    resize();
    if ('ResizeObserver' in window && canvas.parentElement) {
      const ro = new ResizeObserver(() => {
        resize();
        if (prefersReducedMotion) requestRender();
      });
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let elapsed = 0;
    const _targetVec = new THREE.Vector3();

    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const stepScene = (dt) => {
      elapsed += dt;
      const targetExplode = isExploded ? 1 : 0;
      explodeMix = prefersReducedMotion
        ? targetExplode
        : THREE.MathUtils.damp(explodeMix, targetExplode, 5.5, dt);

      layerTargets.forEach((item) => {
        _targetVec.lerpVectors(item.base, item.explode, explodeMix);
        item.obj.position.copy(_targetVec);
      });

      if (!prefersReducedMotion) {
        const idleY = pointerActive ? targetRotY : Math.sin(elapsed * 0.45) * 0.22;
        const idleX = pointerActive ? targetRotX : Math.cos(elapsed * 0.35) * 0.08 + 0.06;
        rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, idleY, 4.2, dt);
        rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, idleX, 4.2, dt);

        coreCrystal.rotation.y += dt * 0.48;
        coreCrystal.rotation.x += dt * 0.22;
        coreCage.rotation.y -= dt * 0.25;
        outerRing.rotation.z += dt * 0.16;
        innerRing.rotation.y -= dt * 0.24;

        plateA.position.y += Math.sin(elapsed * 1.4) * 0.035;
        plateB.position.y += Math.cos(elapsed * 1.25) * 0.035;
        plateC.position.y += Math.sin(elapsed * 1.1 + 1.2) * 0.03;
      } else {
        rootGroup.rotation.set(0.08, -0.22, 0);
      }
    };

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        stepScene(0.016);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Track hero visibility so off-screen WebGL pauses cleanly
    let heroVisible = true;
    if ('IntersectionObserver' in window && heroSection) {
      const visObserver = new IntersectionObserver(
        (entries) => {
          const wasVisible = heroVisible;
          heroVisible = entries[0]?.isIntersecting ?? true;
          if (heroVisible && !wasVisible && !prefersReducedMotion) {
            lastTime = performance.now();
            tick();
          }
        },
        { threshold: 0.05 }
      );
      visObserver.observe(heroSection);
    }

    function tick() {
      if (!heroVisible && !prefersReducedMotion) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      stepScene(dt);
      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (prefersReducedMotion) {
      requestRender();
    } else {
      tick();
    }

    window.addEventListener('beforeunload', () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      envTarget.dispose();
      renderer.dispose();
    });
  };

  // Fallback 3D-projected wireframe polyhedron on 2D Canvas if WebGL or CDN fails
  const initFallback2D = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angleY = -0.35;
    let angleX = 0.22;
    let targetY = -0.35;
    let targetX = 0.22;
    let isExploded = false;
    let explodeScale = 1;

    const vertices = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      [0, -1.45, 0], [0, 1.45, 0], [-1.45, 0, 0], [1.45, 0, 0],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [8, 0], [8, 1], [8, 4], [8, 5],
      [9, 2], [9, 3], [9, 6], [9, 7],
      [10, 0], [10, 3], [10, 4], [10, 7],
      [11, 1], [11, 2], [11, 5], [11, 6],
    ];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const heroSection = document.getElementById('home');
    if (heroSection) {
      heroSection.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
        targetY = nx * 0.65;
        targetX = ny * 0.45;
      }, { passive: true });
    }

    const toggle = () => {
      isExploded = !isExploded;
      if (toggleStructureBtn) {
        toggleStructureBtn.setAttribute('aria-pressed', String(isExploded));
        toggleStructureBtn.textContent = isExploded ? 'Assemble Structure' : 'Inspect Layers';
      }
    };
    canvas.addEventListener('click', toggle);
    if (toggleStructureBtn) toggleStructureBtn.addEventListener('click', toggle);

    const draw = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      ctx.clearRect(0, 0, w, h);

      angleY += (targetY - angleY) * 0.06 + (prefersReducedMotion ? 0 : 0.004);
      angleX += (targetX - angleX) * 0.06;
      explodeScale += ((isExploded ? 1.24 : 1) - explodeScale) * 0.08;

      const scale = Math.min(w, h) * 0.24 * explodeScale;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      const projected = vertices.map(([vx, vy, vz]) => {
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        const depth = 4.2 / (4.2 - z2);
        return [cx + x1 * scale * depth, cy + y2 * scale * depth, z2];
      });

      ctx.lineWidth = 1.4;
      edges.forEach(([a, b], idx) => {
        const p1 = projected[a];
        const p2 = projected[b];
        ctx.strokeStyle = idx < 12 ? 'rgba(96, 165, 250, 0.78)' : 'rgba(56, 189, 248, 0.36)';
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      });

      projected.forEach(([px, py]) => {
        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!prefersReducedMotion) requestAnimationFrame(draw);
    };
    draw();
  };

  initThreeScene().catch(() => {
    initFallback2D();
  });
}
