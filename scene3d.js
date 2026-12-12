// High-Performance Interactive 3D Brand Experience for IZI DEV
// Architecture: Single-pass PBR with procedural 64x32 studio reflection map,
// adaptive mobile/desktop LOD, visibility/scroll pausing, zero GC render loop,
// raycasted 3D module selection (01-05), keyboard/touch support, and 2D Canvas fallback.

const canvas = document.getElementById('heroCanvas3D');
const toggleStructureBtn = document.getElementById('toggle3dStructure');
const chapterButtons = Array.from(document.querySelectorAll('.studio-tab'));
const chapterPanels = Array.from(document.querySelectorAll('.studio-info-panel'));
const activeModuleBadge = document.getElementById('active3dModuleLabel');

const CHAPTER_LABELS = [
  '01 — ABOUT IZI DEV',
  '02 — OUR SERVICES',
  '03 — OUR APPROACH',
  '04 — OUR WORK',
  '05 — LET\'S WORK TOGETHER',
];

// Target sculpture focus angles [rotX, rotY] for each of the 5 brand modules
const CHAPTER_ANGLES = [
  [0.06, -0.15],
  [0.14, -0.58],
  [-0.22, 0.22],
  [0.12, 0.56],
  [-0.18, -0.35],
];

let currentChapter = 0;
let onChapterExternalChange = null;

export function selectBrandChapter(index, focusTab = false) {
  const safeIndex = Math.max(0, Math.min(CHAPTER_LABELS.length - 1, index));
  currentChapter = safeIndex;

  chapterButtons.forEach((btn, idx) => {
    const active = idx === safeIndex;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
    if (focusTab && active) btn.focus();
  });

  chapterPanels.forEach((panel, idx) => {
    const active = idx === safeIndex;
    panel.classList.toggle('is-active', active);
    panel.hidden = !active;
  });

  if (activeModuleBadge) {
    activeModuleBadge.textContent = CHAPTER_LABELS[safeIndex];
  }

  if (typeof onChapterExternalChange === 'function') {
    onChapterExternalChange(safeIndex);
  }
}

// Bind 01-05 UI tabs (mouse, touch, keyboard arrows)
chapterButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => selectBrandChapter(idx));
  btn.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectBrandChapter((idx + 1) % chapterButtons.length, true);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectBrandChapter((idx - 1 + chapterButtons.length) % chapterButtons.length, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectBrandChapter(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectBrandChapter(chapterButtons.length - 1, true);
    }
  });
});

if (canvas) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  const initThreeScene = async () => {
    const THREE = await import('three');

    // Detect software WebGL & low-power mobile devices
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

    const isMobileViewport = window.innerWidth < 768 || isCoarsePointer;
    const isLowPower =
      isSoftwareGl ||
      isMobileViewport ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      Boolean(navigator.connection && navigator.connection.saveData);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl && !isLowPower,
      alpha: true,
      powerPreference: isLowPower ? 'default' : 'high-performance',
      stencil: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = false;

    const maxDpr = isSoftwareGl ? 1 : isLowPower ? 1.25 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 0.15, 7.6);

    // Lightweight procedural 64x32 studio environment map (no offscreen PMREM render passes)
    const createStudioEnvTexture = () => {
      const w = 64;
      const h = 32;
      const data = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) {
        const v = y / (h - 1);
        for (let x = 0; x < w; x++) {
          const u = x / (w - 1);
          const idx = (y * w + x) * 4;
          // Top sky studio band + crisp softbox highlights + dark slate floor
          const keyBand = Math.exp(-Math.pow((u - 0.28) * 5.2, 2)) * Math.exp(-Math.pow((v - 0.78) * 5.0, 2));
          const rimBand = Math.exp(-Math.pow((u - 0.76) * 4.5, 2)) * Math.exp(-Math.pow((v - 0.58) * 4.5, 2));
          const horizon = Math.exp(-Math.pow((v - 0.52) * 3.5, 2)) * 0.35;

          const r = Math.min(255, Math.round(14 + horizon * 70 + keyBand * 225 + rimBand * 65));
          const g = Math.min(255, Math.round(24 + horizon * 105 + keyBand * 235 + rimBand * 165));
          const b = Math.min(255, Math.round(48 + horizon * 175 + keyBand * 255 + rimBand * 255));

          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }
      const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      return tex;
    };

    const envTexture = createStudioEnvTexture();
    scene.environment = envTexture;

    // Efficient 3-light studio rig (zero shadows, zero PointLight falloff loops)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1221, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(4.5, 5.5, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.55);
    rimLight.position.set(-4.8, -2.0, -3.5);
    scene.add(rimLight);

    // Root sculpture group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Shared materials (single-pass MeshStandardMaterial — no expensive transmission pass)
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x101c36,
      metalness: 0.84,
      roughness: 0.24,
    });

    const cobaltMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.48,
      roughness: 0.18,
      emissive: 0x0b1e4d,
      emissiveIntensity: 0.35,
    });

    const coreGlowMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      metalness: 0.22,
      roughness: 0.14,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
    });

    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.26,
    });

    const slatePlateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.25,
      roughness: 0.58,
    });

    // Helper for rounded beveled interface slab geometry
    const bevelSegments = isLowPower ? 1 : 2;
    const createPlateGeometry = (w, h, d) => {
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
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments,
      });
      geo.center();
      return geo;
    };

    // MODULE 0: About IZI DEV — Central Octagonal Housing + Crystalline Core
    const aboutModule = new THREE.Group();
    const octShape = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * 1.04;
      const y = Math.sin(a) * 1.04;
      if (i === 0) octShape.moveTo(x, y);
      else octShape.lineTo(x, y);
    }
    octShape.closePath();

    const holePath = new THREE.Path();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * 0.65;
      const y = Math.sin(a) * 0.65;
      if (i === 0) holePath.moveTo(x, y);
      else holePath.lineTo(x, y);
    }
    holePath.closePath();
    octShape.holes.push(holePath);

    const frameGeo = new THREE.ExtrudeGeometry(octShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments,
    });
    frameGeo.center();

    const primaryFrame = new THREE.Mesh(frameGeo, titaniumMat.clone());
    const coreCrystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 0), coreGlowMat.clone());
    const cageGeo = new THREE.IcosahedronGeometry(0.72, 0);
    const cageEdges = new THREE.EdgesGeometry(cageGeo);
    cageGeo.dispose();
    const coreCage = new THREE.LineSegments(
      cageEdges,
      new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.55 })
    );
    aboutModule.add(primaryFrame, coreCrystal, coreCage);
    rootGroup.add(aboutModule);

    // MODULE 1: Our Services — Right Interface Architecture Slab
    const servicesModule = new THREE.Group();
    const platePrimaryGeo = createPlateGeometry(1.06, 0.68, 0.05);
    const plateSecondaryGeo = createPlateGeometry(0.76, 0.5, 0.04);

    const servicesSlab = new THREE.Mesh(platePrimaryGeo, slatePlateMat.clone());
    const servicesAccentBar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.09, 0.07), cobaltMat.clone());
    servicesAccentBar.position.set(-0.06, 0.16, 0.02);
    const servicesDetailBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.06), brushedSteelMat.clone());
    servicesDetailBar.position.set(-0.14, -0.02, 0.02);
    servicesModule.add(servicesSlab, servicesAccentBar, servicesDetailBar);
    servicesModule.position.set(1.42, 0.62, 0.58);
    servicesModule.rotation.set(-0.16, -0.42, 0.06);
    rootGroup.add(servicesModule);

    // MODULE 2: Our Approach — Precision Orbital Rings
    const approachModule = new THREE.Group();
    const tubularSegs = isLowPower ? 44 : 60;
    const radialSegs = isLowPower ? 8 : 12;
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.66, 0.034, radialSegs, tubularSegs),
      brushedSteelMat.clone()
    );
    outerRing.rotation.set(Math.PI * 0.34, Math.PI * 0.14, 0);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.026, radialSegs, tubularSegs - 8),
      cobaltMat.clone()
    );
    innerRing.rotation.set(-Math.PI * 0.28, 0, Math.PI * 0.22);
    approachModule.add(outerRing, innerRing);
    rootGroup.add(approachModule);

    // MODULE 3: Our Work — Left Showcase Portfolio Slab
    const workModule = new THREE.Group();
    const workSlab = new THREE.Mesh(plateSecondaryGeo, titaniumMat.clone());
    const workHeaderBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.06), brushedSteelMat.clone());
    workHeaderBar.position.set(0, 0.11, 0.02);
    const workFooterBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.06), cobaltMat.clone());
    workFooterBar.position.set(-0.08, -0.07, 0.02);
    workModule.add(workSlab, workHeaderBar, workFooterBar);
    workModule.position.set(-1.46, -0.56, 0.52);
    workModule.rotation.set(0.2, 0.45, -0.08);
    rootGroup.add(workModule);

    // MODULE 4: Let's Work Together — Upper Cobalt Beacon Module
    const contactModule = new THREE.Group();
    const contactSlab = new THREE.Mesh(plateSecondaryGeo, cobaltMat.clone());
    const contactSignal = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), brushedSteelMat.clone());
    contactSignal.position.set(0.24, 0.16, 0.07);
    contactModule.add(contactSlab, contactSignal);
    contactModule.position.set(-1.26, 0.92, -0.44);
    contactModule.rotation.set(0.14, 0.34, 0.1);
    rootGroup.add(contactModule);

    // Dispose template materials not assigned directly
    titaniumMat.dispose();
    cobaltMat.dispose();
    coreGlowMat.dispose();
    brushedSteelMat.dispose();
    slatePlateMat.dispose();

    // Instanced spatial nodes (lightweight count: 12 mobile / 24 desktop)
    const nodeCount = isLowPower ? 12 : 24;
    const nodeGeo = new THREE.OctahedronGeometry(0.038, 0);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
    const nodeInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 2.15 + (i % 3) * 0.2;
      dummy.position.set(
        rad * Math.sin(phi) * Math.cos(theta),
        rad * Math.cos(phi) * 0.72,
        rad * Math.sin(phi) * Math.sin(theta)
      );
      dummy.scale.setScalar(0.75 + (i % 3) * 0.2);
      dummy.updateMatrix();
      nodeInstanced.setMatrixAt(i, dummy.matrix);
    }
    nodeInstanced.instanceMatrix.needsUpdate = true;
    nodeInstanced.computeBoundingSphere();
    rootGroup.add(nodeInstanced);

    // Tag raycastable meshes with their chapter index (0..4)
    const interactiveMeshes = [];
    const registerInteractiveModule = (group, chapterIdx, basePos, explodePos) => {
      group.userData.chapterIndex = chapterIdx;
      group.userData.basePos = basePos;
      group.userData.explodePos = explodePos;
      group.traverse((child) => {
        if (child.isMesh) {
          child.userData.chapterIndex = chapterIdx;
          child.userData.baseEmissive = child.material.emissive ? child.material.emissive.getHex() : 0x000000;
          child.userData.baseEmissiveIntensity = child.material.emissiveIntensity ?? 0;
          interactiveMeshes.push(child);
        }
      });
    };

    registerInteractiveModule(aboutModule, 0, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0.35));
    registerInteractiveModule(servicesModule, 1, new THREE.Vector3(1.42, 0.62, 0.58), new THREE.Vector3(1.88, 0.88, 0.92));
    registerInteractiveModule(approachModule, 2, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -0.35));
    registerInteractiveModule(workModule, 3, new THREE.Vector3(-1.46, -0.56, 0.52), new THREE.Vector3(-1.92, -0.82, 0.88));
    registerInteractiveModule(contactModule, 4, new THREE.Vector3(-1.26, 0.92, -0.44), new THREE.Vector3(-1.68, 1.22, -0.72));

    const moduleGroups = [aboutModule, servicesModule, approachModule, workModule, contactModule];

    // Pre-allocated animation & raycast helpers (zero GC in loop)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const _targetVec = new THREE.Vector3();
    let hoveredChapter = -1;
    let isExploded = false;
    let explodeMix = 0;
    let targetRotX = CHAPTER_ANGLES[0][0];
    let targetRotY = CHAPTER_ANGLES[0][1];
    let pointerActive = false;
    let cachedRect = canvas.getBoundingClientRect();
    let lastRaycastTime = 0;

    const refreshModuleHighlights = () => {
      moduleGroups.forEach((group, idx) => {
        const isSelected = idx === currentChapter;
        const isHovered = idx === hoveredChapter;
        group.traverse((child) => {
          if (!child.isMesh || !child.material.emissive) return;
          if (isSelected || isHovered) {
            child.material.emissive.setHex(0x2563eb);
            child.material.emissiveIntensity = isSelected ? 0.65 : 0.45;
          } else {
            child.material.emissive.setHex(child.userData.baseEmissive);
            child.material.emissiveIntensity = child.userData.baseEmissiveIntensity;
          }
        });
      });
    };

    refreshModuleHighlights();

    onChapterExternalChange = (idx) => {
      const [rx, ry] = CHAPTER_ANGLES[idx] || CHAPTER_ANGLES[0];
      targetRotX = rx;
      targetRotY = ry;
      pointerActive = false;
      refreshModuleHighlights();
      if (prefersReducedMotion) requestRender();
    };

    const updateRectCache = () => {
      cachedRect = canvas.getBoundingClientRect();
    };

    const onScrollInvalidate = () => {
      cachedRect = null;
    };
    window.addEventListener('scroll', onScrollInvalidate, { passive: true });

    const getCanvasRect = () => {
      if (!cachedRect) cachedRect = canvas.getBoundingClientRect();
      return cachedRect;
    };

    const heroSection = document.getElementById('home');
    const onPointerMove = (event) => {
      const rect = getCanvasRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = THREE.MathUtils.clamp(nx * 0.45, -0.58, 0.58);
      targetRotX = THREE.MathUtils.clamp(ny * 0.28, -0.34, 0.34);
      pointerActive = true;

      // Throttle raycasting to ~16Hz while moving over canvas
      if (event.target === canvas) {
        const now = performance.now();
        if (now - lastRaycastTime >= 60) {
          lastRaycastTime = now;
          pointerNdc.set(nx, -ny);
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(interactiveMeshes, false);
          const nextHover = hits.length > 0 ? hits[0].object.userData.chapterIndex : -1;
          if (nextHover !== hoveredChapter) {
            hoveredChapter = nextHover;
            canvas.style.cursor = hoveredChapter >= 0 ? 'pointer' : 'grab';
            refreshModuleHighlights();
            if (prefersReducedMotion) requestRender();
          }
        }
      }
    };

    const onPointerLeave = () => {
      pointerActive = false;
      if (hoveredChapter !== -1) {
        hoveredChapter = -1;
        canvas.style.cursor = 'grab';
        refreshModuleHighlights();
      }
    };

    const onCanvasClick = (event) => {
      const rect = getCanvasRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const clickedChapter = hits[0].object.userData.chapterIndex;
        selectBrandChapter(clickedChapter);
      } else {
        // Clicking empty space cycles smoothly to next brand chapter
        selectBrandChapter((currentChapter + 1) % CHAPTER_LABELS.length);
      }
    };

    const onToggleStructure = () => {
      isExploded = !isExploded;
      if (toggleStructureBtn) {
        toggleStructureBtn.setAttribute('aria-pressed', String(isExploded));
        toggleStructureBtn.textContent = isExploded ? 'Assemble View' : 'Explode View';
      }
      if (prefersReducedMotion) requestRender();
    };

    if (heroSection) {
      heroSection.addEventListener('pointermove', onPointerMove, { passive: true });
      heroSection.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }
    canvas.addEventListener('click', onCanvasClick);
    if (toggleStructureBtn) {
      toggleStructureBtn.addEventListener('click', onToggleStructure);
    }

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const width = Math.max(parent.clientWidth, 240);
      const height = Math.max(parent.clientHeight, 240);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      camera.position.z = width < 440 ? 9.0 : 7.6;
      updateRectCache();
    };

    resize();
    let resizeObserver = null;
    if ('ResizeObserver' in window && canvas.parentElement) {
      resizeObserver = new ResizeObserver(() => {
        resize();
        if (prefersReducedMotion) requestRender();
      });
      resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    // Visibility + Viewport pause management
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let heroVisible = true;
    let tabVisible = !document.hidden;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastMobileDraw = 0;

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
        : THREE.MathUtils.damp(explodeMix, targetExplode, 5.8, dt);

      moduleGroups.forEach((group, idx) => {
        const floatY =
          !prefersReducedMotion && idx !== 0 && idx !== 2
            ? Math.sin(elapsed * 1.15 + idx * 1.4) * 0.045
            : 0;
        const selectedPop = idx === currentChapter && idx !== 0 ? 0.14 : 0;
        _targetVec.lerpVectors(group.userData.basePos, group.userData.explodePos, explodeMix);
        group.position.set(_targetVec.x, _targetVec.y + floatY, _targetVec.z + selectedPop);
      });

      if (!prefersReducedMotion) {
        const [chapterX, chapterY] = CHAPTER_ANGLES[currentChapter] || CHAPTER_ANGLES[0];
        const idleY = pointerActive ? targetRotY : chapterY + Math.sin(elapsed * 0.45) * 0.14;
        const idleX = pointerActive ? targetRotX : chapterX + Math.cos(elapsed * 0.35) * 0.06;
        rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, idleY, 4.5, dt);
        rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, idleX, 4.5, dt);

        coreCrystal.rotation.y += dt * 0.42;
        coreCrystal.rotation.x += dt * 0.18;
        coreCage.rotation.y -= dt * 0.22;
        outerRing.rotation.z += dt * 0.14;
        innerRing.rotation.y -= dt * 0.2;
      } else {
        const [chapterX, chapterY] = CHAPTER_ANGLES[currentChapter] || CHAPTER_ANGLES[0];
        rootGroup.rotation.set(chapterX, chapterY, 0);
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

    const startLoopIfActive = () => {
      if (prefersReducedMotion || !heroVisible || !tabVisible || frameId) return;
      lastTime = performance.now();
      tick();
    };

    const stopLoop = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        frameId = 0;
      }
    };

    function tick() {
      if (!heroVisible || !tabVisible || prefersReducedMotion) {
        frameId = 0;
        return;
      }

      const now = performance.now();
      // Pace mobile idle rendering (~33ms = 30fps) when pointer is inactive to save battery
      if (isLowPower && !pointerActive && now - lastMobileDraw < 32) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastMobileDraw = now;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      stepScene(dt);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    let visObserver = null;
    if ('IntersectionObserver' in window && heroSection) {
      visObserver = new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0]?.isIntersecting ?? true;
          if (heroVisible) startLoopIfActive();
          else stopLoop();
        },
        { threshold: 0.05 }
      );
      visObserver.observe(heroSection);
    }

    const onVisibilityChange = () => {
      tabVisible = !document.hidden;
      if (tabVisible) startLoopIfActive();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (prefersReducedMotion) {
      requestRender();
    } else {
      startLoopIfActive();
    }

    // Complete GPU + event listener disposal to prevent memory leaks
    const cleanup = () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('scroll', onScrollInvalidate);
      window.removeEventListener('resize', resize);
      if (heroSection) {
        heroSection.removeEventListener('pointermove', onPointerMove);
        heroSection.removeEventListener('pointerleave', onPointerLeave);
      }
      canvas.removeEventListener('click', onCanvasClick);
      if (toggleStructureBtn) {
        toggleStructureBtn.removeEventListener('click', onToggleStructure);
      }
      resizeObserver?.disconnect();
      visObserver?.disconnect();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      envTexture.dispose();
      renderer.dispose();
    };

    window.addEventListener('pagehide', cleanup, { once: true });
  };

  // Fallback 3D-projected interactive sculpture on 2D Canvas (if WebGL or CDN unavailable)
  const initFallback2D = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angleY = CHAPTER_ANGLES[0][1];
    let angleX = CHAPTER_ANGLES[0][0];
    let targetY = angleY;
    let targetX = angleX;
    let isExploded = false;
    let explodeScale = 1;
    let rafId = 0;

    const vertices = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      [0, -1.4, 0], [0, 1.4, 0], [-1.4, 0, 0], [1.4, 0, 0],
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

    onChapterExternalChange = (idx) => {
      const [rx, ry] = CHAPTER_ANGLES[idx] || CHAPTER_ANGLES[0];
      targetX = rx * 1.4;
      targetY = ry * 1.4;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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

    canvas.addEventListener('click', () => {
      selectBrandChapter((currentChapter + 1) % CHAPTER_LABELS.length);
    });
    if (toggleStructureBtn) {
      toggleStructureBtn.addEventListener('click', () => {
        isExploded = !isExploded;
        toggleStructureBtn.setAttribute('aria-pressed', String(isExploded));
        toggleStructureBtn.textContent = isExploded ? 'Assemble View' : 'Explode View';
      });
    }

    const draw = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      ctx.clearRect(0, 0, w, h);

      angleY += (targetY - angleY) * 0.07 + (prefersReducedMotion ? 0 : 0.004);
      angleX += (targetX - angleX) * 0.07;
      explodeScale += ((isExploded ? 1.2 : 1) - explodeScale) * 0.08;

      const scale = Math.min(w, h) * 0.25 * explodeScale;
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
        return [cx + x1 * scale * depth, cy + y2 * scale * depth];
      });

      ctx.lineWidth = 1.4;
      edges.forEach(([a, b], idx) => {
        const p1 = projected[a];
        const p2 = projected[b];
        ctx.strokeStyle = idx < 12 ? 'rgba(96, 165, 250, 0.8)' : 'rgba(56, 189, 248, 0.38)';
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

      if (!prefersReducedMotion) rafId = requestAnimationFrame(draw);
    };

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId && !prefersReducedMotion) draw();
    });
    draw();
  };

  initThreeScene().catch(() => {
    initFallback2D();
  });
}
