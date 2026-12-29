/**
 * Pati Mafyası — Interactive 3D WebGL (Three.js) Tabletop Renderer
 * Features:
 *  - Moody speakeasy room with brass overhead spotlight & felt poker table
 *  - 8 custom 3D Mafia Cat figurines (ears, eyes, snout, hats/shades/monocle/pearls, suits)
 *  - 3D Foam/Water Revolvers rotating smoothly toward targets + glowing laser sight beams
 *  - Ducking (lie flat), Shot recoil & particle bursts, Muzzle flashes, Eliminated knockout
 *  - 3D Clickable Center Loot Objects (cash stacks, spinning diamonds, framed paintings, medkits, clips, golden crown)
 *  - Raycast click & hover directly on 3D cats and 3D loot + smooth camera orbit/parallax
 */

(function () {
  const CAT_3D_COLORS = {
    don_tekir:      { fur: 0xe67e22, accent: 0xc0392b, eye: 0x2ecc71, accessory: "fedora" },
    madam_siyam:    { fur: 0xf2e3cf, accent: 0x8e44ad, eye: 0x5dade2, accessory: "pearls", mask: 0x5d4037 },
    kara_pence:     { fur: 0x2b3642, accent: 0x2980b9, eye: 0xf1c40f, accessory: "shades" },
    pamuk_pasa:     { fur: 0xf4f6f7, accent: 0xe74c3c, eye: 0x3498db, accessory: "tophat" },
    biyikli_sarman: { fur: 0xf1c40f, accent: 0x16a085, eye: 0x27ae60, accessory: "mustache" },
    duman_reis:     { fur: 0x85929e, accent: 0x1abc9c, eye: 0xf39c12, accessory: "beret" },
    cizgili_boncuk: { fur: 0xf5b041, accent: 0xc0392b, eye: 0x16a085, accessory: "scarf" },
    gece_golgesi:   { fur: 0x1c2833, accent: 0xf1c40f, eye: 0xaf7ac5, accessory: "monocle" },
  };

  class PatiScene3D {
    constructor(containerEl, callbacks = {}) {
      this.container = containerEl;
      this.callbacks = callbacks;
      this.ready = false;

      if (typeof window.THREE === "undefined") {
        console.warn("Three.js not loaded; 3D disabled.");
        return;
      }

      this.THREE = window.THREE;
      this.clock = new this.THREE.Clock();
      this.raycaster = new this.THREE.Raycaster();
      this.mouse = new this.THREE.Vector2(-99, -99);
      this.pointerDownPos = { x: 0, y: 0 };

      // Camera orbit state
      this.camYaw = 0;
      this.camPitch = 0.68; // rad above horizontal
      this.camDist = 15.6;
      this.targetCamYaw = 0;
      this.targetCamPitch = 0.68;
      this.targetCamDist = 15.6;
      this.isDragging = false;
      this.shakeTime = 0;

      // Scene registries
      this.playerMeshes = new Map(); // playerId -> { root, bodyGroup, gunPivot, hitRing, crown, basePos, baseAngle, ... }
      this.lootMeshes = [];          // [{ group, lootId, isGodfather, clickable, banned, basePos, ... }]
      this.beamGroup = new this.THREE.Group();
      this.fxParticles = [];
      this.hoveredObj = null;
      this.lastGameState = null;
      this.interactiveState = {
        clickableSeats: new Map(), // playerId -> mode
        selectedSeatId: null,
        lootClickable: false,
        bannedCategory: null,
        selectedLootIds: [],
      };

      this._initRenderer();
      this._buildRoomAndTable();
      this._bindEvents();
      this.ready = true;
      this._animate();
    }

    _initRenderer() {
      const THREE = this.THREE;
      const w = Math.max(300, this.container.clientWidth);
      const h = Math.max(240, this.container.clientHeight);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0c070b);
      this.scene.fog = new THREE.FogExp2(0x0c070b, 0.026);

      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
      this._updateCameraPosition(true);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.canvas = this.renderer.domElement;
      this.canvas.className = "webgl-canvas";
      this.container.insertBefore(this.canvas, this.container.firstChild);

      // Lighting: warm speakeasy overhead spotlight + ambient rim lights
      const hemi = new THREE.HemisphereLight(0xffe6b8, 0x1a1020, 0.55);
      this.scene.add(hemi);

      const spot = new THREE.SpotLight(0xffdfa0, 2.35, 36, Math.PI / 3.2, 0.45, 1.1);
      spot.position.set(0, 14, 1);
      spot.castShadow = true;
      spot.shadow.mapSize.width = 1024;
      spot.shadow.mapSize.height = 1024;
      spot.shadow.bias = -0.0005;
      this.scene.add(spot);

      const rimLeft = new THREE.PointLight(0xe74c3c, 0.7, 25);
      rimLeft.position.set(-10, 5, -6);
      this.scene.add(rimLeft);

      const rimRight = new THREE.PointLight(0x48dbfb, 0.55, 25);
      rimRight.position.set(10, 5, -6);
      this.scene.add(rimRight);

      this.playersGroup = new THREE.Group();
      this.lootGroup = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.scene.add(this.playersGroup);
      this.scene.add(this.lootGroup);
      this.scene.add(this.beamGroup);
      this.scene.add(this.fxGroup);
    }

    _buildRoomAndTable() {
      const THREE = this.THREE;

      // Dark wood speakeasy floor
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(30, 48),
        new THREE.MeshStandardMaterial({ color: 0x140d12, roughness: 0.9, metalness: 0.05 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.2;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Table pedestal
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 2.4, 2.2, 24),
        new THREE.MeshStandardMaterial({ color: 0x2b1710, roughness: 0.6, metalness: 0.2 })
      );
      pedestal.position.y = -1.1;
      this.scene.add(pedestal);

      // Mahogany outer table rim
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(6.35, 0.42, 18, 64),
        new THREE.MeshStandardMaterial({ color: 0x4a2518, roughness: 0.35, metalness: 0.22 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.08;
      rim.receiveShadow = true;
      rim.castShadow = true;
      this.scene.add(rim);

      // Brass inlaid ring
      const brassRing = new THREE.Mesh(
        new THREE.TorusGeometry(5.95, 0.055, 10, 64),
        new THREE.MeshStandardMaterial({ color: 0xe8b959, roughness: 0.28, metalness: 0.82 })
      );
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = 0.14;
      this.scene.add(brassRing);

      // Emerald felt surface
      const felt = new THREE.Mesh(
        new THREE.CylinderGeometry(6.25, 6.25, 0.22, 64),
        new THREE.MeshStandardMaterial({ color: 0x124532, roughness: 0.92, metalness: 0.02 })
      );
      felt.position.y = -0.02;
      felt.receiveShadow = true;
      this.scene.add(felt);

      // Inner gold betting circle
      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(3.25, 3.33, 64),
        new THREE.MeshBasicMaterial({ color: 0xe8b959, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.102;
      this.scene.add(innerRing);

      // Overhead brass lamp shade (visual prop high above)
      const lamp = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 1.0, 24, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x195c3c, roughness: 0.35, metalness: 0.4, side: THREE.DoubleSide })
      );
      lamp.position.set(0, 10.2, 0);
      this.scene.add(lamp);

      // Ambient floating golden dust particles
      const dustGeo = new THREE.BufferGeometry();
      const dustCount = 90;
      const positions = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = Math.random() * 8 + 0.5;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
      }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      this.dustPoints = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({ color: 0xffdf8e, size: 0.08, transparent: true, opacity: 0.38 })
      );
      this.scene.add(this.dustPoints);
    }

    _createCatFigurine(avatarId) {
      const THREE = this.THREE;
      const prof = CAT_3D_COLORS[avatarId] || CAT_3D_COLORS.don_tekir;

      const root = new THREE.Group();
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      // Selection / Target ring on table beneath cat
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe8b959,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      });
      const hitRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.22, 32), ringMat);
      hitRing.rotation.x = -Math.PI / 2;
      hitRing.position.y = 0.13;
      root.add(hitRing);

      // Pedestal disc (figurine base)
      const baseMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.92, 0.16, 24),
        new THREE.MeshStandardMaterial({ color: 0x1c141d, roughness: 0.4, metalness: 0.45 })
      );
      baseMesh.position.y = 0.16;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      bodyGroup.add(baseMesh);

      // Mafia Suit Torso
      const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e1e2a, roughness: 0.65 });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.68, 1.05, 18), suitMat);
      torso.position.y = 0.76;
      torso.castShadow = true;
      bodyGroup.add(torso);

      // White shirt V + Bowtie
      const shirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.52, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.7 })
      );
      shirt.position.set(0, 0.88, 0.46);
      bodyGroup.add(shirt);

      const tieMat = new THREE.MeshStandardMaterial({ color: prof.accent, roughness: 0.4 });
      const tieL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), tieMat);
      tieL.rotation.z = -Math.PI / 2;
      tieL.position.set(-0.11, 1.15, 0.53);
      const tieR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), tieMat);
      tieR.rotation.z = Math.PI / 2;
      tieR.position.set(0.11, 1.15, 0.53);
      bodyGroup.add(tieL, tieR);

      // Cat Head
      const furMat = new THREE.MeshStandardMaterial({ color: prof.fur, roughness: 0.62 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18), furMat);
      head.scale.set(1.06, 0.94, 0.96);
      head.position.y = 1.66;
      head.castShadow = true;
      bodyGroup.add(head);

      // Pointy Cat Ears
      const earGeo = new THREE.ConeGeometry(0.23, 0.46, 4);
      const earL = new THREE.Mesh(earGeo, furMat);
      earL.position.set(-0.4, 2.22, 0.02);
      earL.rotation.z = 0.25;
      earL.castShadow = true;
      const earR = new THREE.Mesh(earGeo, furMat);
      earR.position.set(0.4, 2.22, 0.02);
      earR.rotation.z = -0.25;
      earR.castShadow = true;
      bodyGroup.add(earL, earR);

      // Snout + Pink Nose
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.1, 3),
        new THREE.MeshStandardMaterial({ color: 0xe57373, roughness: 0.4 })
      );
      nose.rotation.x = Math.PI;
      nose.position.set(0, 1.57, 0.6);
      bodyGroup.add(nose);

      // Eyes (glow slightly so expressions read clearly at table distance!)
      const eyeMat = new THREE.MeshStandardMaterial({
        color: prof.eye,
        emissive: prof.eye,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090909 });
      [-0.23, 0.23].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), eyeMat);
        eye.position.set(ex, 1.72, 0.52);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), pupilMat);
        pupil.position.set(ex, 1.72, 0.61);
        bodyGroup.add(eye, pupil);
      });

      // Signature Mafia Accessory
      if (prof.accessory === "fedora") {
        const brim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.74, 0.74, 0.06, 20),
          new THREE.MeshStandardMaterial({ color: 0x2c2420, roughness: 0.7 })
        );
        brim.position.set(0, 2.18, 0);
        const top = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.52, 0.36, 18),
          new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.7 })
        );
        top.position.set(0, 2.38, 0);
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.53, 0.09, 18),
          new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 })
        );
        band.position.set(0, 2.25, 0);
        bodyGroup.add(brim, top, band);
      } else if (prof.accessory === "tophat") {
        const brim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.68, 0.06, 20),
          new THREE.MeshStandardMaterial({ color: 0x16161d, roughness: 0.4 })
        );
        brim.position.y = 2.18;
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.44, 0.42, 0.68, 20),
          new THREE.MeshStandardMaterial({ color: 0x20202b, roughness: 0.4 })
        );
        cyl.position.y = 2.52;
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.44, 0.44, 0.1, 20),
          new THREE.MeshStandardMaterial({ color: 0xe8b959, metalness: 0.7, roughness: 0.3 })
        );
        band.position.y = 2.25;
        bodyGroup.add(brim, cyl, band);
      } else if (prof.accessory === "shades") {
        const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, metalness: 0.85, roughness: 0.15 });
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.2, 0.14), shadeMat);
        glass.position.set(0, 1.74, 0.58);
        bodyGroup.add(glass);
      } else if (prof.accessory === "monocle") {
        const mono = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.028, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0xf1c40f, metalness: 0.85, roughness: 0.2 })
        );
        mono.position.set(0.23, 1.73, 0.61);
        bodyGroup.add(mono);
      } else if (prof.accessory === "pearls") {
        const pearlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.15 });
        for (let i = -2; i <= 2; i++) {
          const p = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pearlMat);
          p.position.set(i * 0.13, 1.17 - Math.abs(i) * 0.02, 0.54 - Math.abs(i) * 0.05);
          bodyGroup.add(p);
        }
      } else if (prof.accessory === "beret") {
        const beret = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 18, 12),
          new THREE.MeshStandardMaterial({ color: 0x1b4f72, roughness: 0.8 })
        );
        beret.scale.set(1.1, 0.35, 1.1);
        beret.position.set(0.08, 2.22, 0);
        beret.rotation.z = -0.18;
        bodyGroup.add(beret);
      } else if (prof.accessory === "mustache") {
        const stache = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.11, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x6e2c00, roughness: 0.8 })
        );
        stache.position.set(0, 1.48, 0.6);
        bodyGroup.add(stache);
      }

      // Golden Godfather Crown (toggled on/off dynamically)
      const crown = new THREE.Group();
      const crownRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.32, 0.24, 8),
        new THREE.MeshStandardMaterial({
          color: 0xffd875,
          emissive: 0xb8860b,
          emissiveIntensity: 0.35,
          metalness: 0.85,
          roughness: 0.2,
        })
      );
      crown.add(crownRing);
      crown.position.set(0, 2.75, 0);
      crown.visible = false;
      bodyGroup.add(crown);

      // 3D Foam/Water Revolver on rotating pivot (points at target!)
      const gunPivot = new THREE.Group();
      gunPivot.position.set(0, 1.05, 0);

      const gunModel = new THREE.Group();
      gunModel.position.set(0.56, 0, 0.45);
      const gunMetal = new THREE.MeshStandardMaterial({ color: 0x4b5c6b, metalness: 0.72, roughness: 0.28 });
      const gunAccent = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.35, metalness: 0.2 });

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.82, 12), gunMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.08, 0.36);
      barrel.castShadow = true;

      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.12, 12), gunAccent);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(0, 0.08, 0.78);

      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 12), gunAccent);
      cylinder.rotation.x = Math.PI / 2;
      cylinder.position.set(0, 0.05, 0.06);

      const grip = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.34, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.7 })
      );
      grip.position.set(0, -0.14, -0.08);
      grip.rotation.x = -0.3;

      gunModel.add(barrel, tip, cylinder, grip);
      gunPivot.add(gunModel);
      bodyGroup.add(gunPivot);

      // Invisible generous raycast hitbox for easy clicking!
      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 2.8, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.4;
      root.add(hitbox);

      return { root, bodyGroup, gunPivot, gunModel, hitRing, crown, hitbox };
    }

    _create3DLootMesh(card, isGodfather = false) {
      const THREE = this.THREE;
      const g = new THREE.Group();

      if (isGodfather) {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.62, 0.18, 24),
          new THREE.MeshStandardMaterial({ color: 0x5c3a14, roughness: 0.4, metalness: 0.3 })
        );
        base.position.y = 0.09;
        const crown = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.34, 0.42, 8),
          new THREE.MeshStandardMaterial({
            color: 0xffd875,
            emissive: 0xc98a12,
            emissiveIntensity: 0.4,
            metalness: 0.88,
            roughness: 0.18,
          })
        );
        crown.position.y = 0.38;
        crown.castShadow = true;
        g.add(base, crown);
      } else if (card.type === "bill") {
        const col = card.value >= 20000 ? 0xf1c40f : card.value >= 10000 ? 0x2ecc71 : 0x5dade2;
        const stack = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.24, 0.56),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.15 })
        );
        stack.position.y = 0.12;
        stack.castShadow = true;
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.26, 0.58),
          new THREE.MeshStandardMaterial({ color: 0xfef5e7, roughness: 0.5 })
        );
        band.position.y = 0.12;
        g.add(stack, band);
      } else if (card.type === "diamond") {
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.44, 0),
          new THREE.MeshStandardMaterial({
            color: 0x48dbfb,
            emissive: 0x0abde3,
            emissiveIntensity: 0.38,
            roughness: 0.08,
            metalness: 0.75,
          })
        );
        gem.position.y = 0.48;
        gem.castShadow = true;
        g.add(gem);
      } else if (card.type === "painting") {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.92, 0.09),
          new THREE.MeshStandardMaterial({ color: 0xd4ac0d, metalness: 0.7, roughness: 0.3 })
        );
        frame.position.y = 0.5;
        frame.rotation.x = -0.28;
        frame.castShadow = true;
        const canvas = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.72, 0.11),
          new THREE.MeshStandardMaterial({ color: 0x8e44ad, roughness: 0.75 })
        );
        canvas.position.y = 0.5;
        canvas.rotation.x = -0.28;
        g.add(frame, canvas);
      } else if (card.type === "medkit") {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.38, 0.58),
          new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.4 })
        );
        box.position.y = 0.19;
        box.castShadow = true;
        const crossMat = new THREE.MeshBasicMaterial({ color: 0xe74c3c });
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.41, 0.12), crossMat);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.41, 0.36), crossMat);
        c1.position.y = 0.19;
        c2.position.y = 0.19;
        g.add(box, c1, c2);
      } else if (card.type === "clip") {
        const mag = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.62, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x566573, metalness: 0.75, roughness: 0.3 })
        );
        mag.position.y = 0.32;
        mag.rotation.z = 0.18;
        mag.castShadow = true;
        const bullet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.36, 10),
          new THREE.MeshStandardMaterial({ color: 0xf39c12, metalness: 0.85, roughness: 0.2 })
        );
        bullet.rotation.z = Math.PI / 2;
        bullet.position.set(0.05, 0.62, 0);
        g.add(mag, bullet);
      }

      // Highlight halo beneath clickable loot
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.48, 0.62, 24),
        new THREE.MeshBasicMaterial({ color: 0x2ecc71, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.02;
      g.add(halo);

      // Generous raycast hitbox
      const hitbox = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.4;
      g.add(hitbox);

      return { group: g, halo, hitbox };
    }

    // ------------------------------------------------------------------
    // Public Sync API called by app.js on every state update
    // ------------------------------------------------------------------

    syncState(game, viewerId, interactiveState) {
      if (!this.ready || !game) return;
      const THREE = this.THREE;
      this.lastGameState = game;
      this.interactiveState = interactiveState || this.interactiveState;

      // Rotate player order so viewer sits right in front of the camera (angle = +PI/2 -> +Z)
      const players = game.players || [];
      const myIdx = Math.max(0, players.findIndex((p) => p.id === viewerId));
      const rotated = players.slice(myIdx).concat(players.slice(0, myIdx));
      const count = rotated.length;
      const seatRadius = 5.15;

      // Rebuild player meshes if roster changed
      const activeIds = new Set(rotated.map((p) => p.id));
      for (const [pid, obj] of this.playerMeshes.entries()) {
        if (!activeIds.has(pid)) {
          this.playersGroup.remove(obj.root);
          this.playerMeshes.delete(pid);
        }
      }

      rotated.forEach((p, idx) => {
        // Angle: idx 0 at front (+PI/2 -> x=0, z=+seatRadius), going clockwise around table
        const angle = Math.PI / 2 + (idx / count) * Math.PI * 2;
        const x = Math.cos(angle) * seatRadius;
        const z = Math.sin(angle) * seatRadius;
        const facingCenter = Math.atan2(-x, -z);

        let entry = this.playerMeshes.get(p.id);
        if (!entry || entry.avatarId !== p.avatar_id) {
          if (entry) this.playersGroup.remove(entry.root);
          const fig = this._createCatFigurine(p.avatar_id);
          fig.hitbox.userData = { kind: "seat", playerId: p.id };
          this.playersGroup.add(fig.root);
          entry = {
            ...fig,
            avatarId: p.avatar_id,
            currentTilt: 0,
            targetTilt: 0,
            currentGunYaw: 0,
            targetGunYaw: 0,
          };
          this.playerMeshes.set(p.id, entry);
        }

        entry.root.position.set(x, 0, z);
        entry.root.rotation.y = facingCenter;
        entry.baseAngle = facingCenter;
        entry.worldPos = new THREE.Vector3(x, 1.2, z);
        entry.player = p;

        // Godfather crown
        entry.crown.visible = Boolean(p.is_godfather && p.alive);

        // Standing / Ducked / Shot / Eliminated posture
        const inDuckablePhase = !["CHOOSE_BULLET", "HOLD_UP", "LOBBY"].includes(game.phase);
        if (!p.alive) {
          entry.targetTilt = -Math.PI / 2.05; // Knocked flat backwards!
        } else if (!p.standing && inDuckablePhase) {
          entry.targetTilt = -1.18; // Ducked / laid down!
        } else {
          entry.targetTilt = 0;
        }

        // Show gun during aiming / courage / shootout phases
        const showGun =
          p.alive &&
          p.standing &&
          ["HOLD_UP", "KID_AIM", "CUNNING_SWAP", "GODFATHER_PRIVILEGE", "COURAGE", "SMART_SWAP", "SHOOTOUT_REVEAL"].includes(
            game.phase
          );
        entry.gunPivot.visible = showGun;

        // Hit ring highlight
        const clickMode = this.interactiveState.clickableSeats.get(p.id);
        const isSelected = this.interactiveState.selectedSeatId === p.id;
        const isActiveLoot = game.phase === "LOOT_SHARE" && game.current_loot_picker_id === p.id;
        if (isSelected) {
          entry.hitRing.material.color.setHex(0xffd875);
          entry.hitRing.material.opacity = 0.95;
        } else if (clickMode) {
          entry.hitRing.material.color.setHex(0xff4757);
          entry.hitRing.material.opacity = 0.85;
        } else if (isActiveLoot) {
          entry.hitRing.material.color.setHex(0x2ecc71);
          entry.hitRing.material.opacity = 0.85;
        } else if (p.id === viewerId) {
          entry.hitRing.material.color.setHex(0xe8b959);
          entry.hitRing.material.opacity = 0.42;
        } else {
          entry.hitRing.material.opacity = 0.0;
        }
      });

      // Compute gun rotation + 3D laser beams
      this._rebuildAimBeams(game, viewerId);

      // Rebuild center 3D loot items
      this._rebuildCenterLoot(game);
    }

    _rebuildAimBeams(game, viewerId) {
      const THREE = this.THREE;
      while (this.beamGroup.children.length > 0) {
        const ch = this.beamGroup.children.pop();
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) ch.material.dispose();
      }

      const showBeams = [
        "HOLD_UP",
        "KID_AIM",
        "CUNNING_SWAP",
        "GODFATHER_PRIVILEGE",
        "COURAGE",
        "SMART_SWAP",
        "SHOOTOUT_REVEAL",
      ].includes(game.phase);

      for (const [pid, entry] of this.playerMeshes.entries()) {
        const p = entry.player;
        if (!showBeams || !p || !p.alive || !p.target_id) {
          entry.targetGunYaw = 0;
          continue;
        }
        const targetEntry = this.playerMeshes.get(p.target_id);
        if (!targetEntry) continue;

        // Rotate gunPivot locally so gun points right at target!
        const dx = targetEntry.root.position.x - entry.root.position.x;
        const dz = targetEntry.root.position.z - entry.root.position.z;
        const worldYaw = Math.atan2(dx, dz);
        let relYaw = worldYaw - entry.baseAngle;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        entry.targetGunYaw = relYaw;

        if (!p.standing && game.phase === "SHOOTOUT_REVEAL") continue;

        // Create curved 3D glowing laser beam from shooter barrel to target chest
        const start = entry.root.position.clone().add(new THREE.Vector3(0, 1.32, 0));
        const end = targetEntry.root.position.clone().add(new THREE.Vector3(0, 1.48, 0));
        const dir = end.clone().sub(start).normalize();
        start.add(dir.clone().multiplyScalar(0.95));
        end.sub(dir.clone().multiplyScalar(0.85));

        const mid = start.clone().add(end).multiplyScalar(0.5);
        mid.y += 0.62; // graceful arc above the loot!

        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const aimsAtMe = p.target_id === viewerId;
        const isMyAim = p.id === viewerId;
        const color = aimsAtMe ? 0xff4757 : isMyAim ? 0x2ecc71 : 0xf5b041;
        const radius = aimsAtMe ? 0.048 : isMyAim ? 0.042 : 0.03;

        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 22, radius, 6, false),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: aimsAtMe ? 0.92 : 0.72 })
        );
        this.beamGroup.add(tube);

        // Arrowhead cone at target end
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 3.4, 0.36, 8),
          new THREE.MeshBasicMaterial({ color })
        );
        cone.position.copy(end);
        const tangent = curve.getTangent(1).normalize();
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        this.beamGroup.add(cone);
      }
    }

    _rebuildCenterLoot(game) {
      while (this.lootGroup.children.length > 0) {
        this.lootGroup.remove(this.lootGroup.children[0]);
      }
      this.lootMeshes = [];

      const items = [];
      if (game.godfather_token_available) {
        items.push({ isGodfather: true, card: { id: "__godfather__", type: "godfather", label: "Başkedi Mührü" } });
      }
      (game.center_loot || []).forEach((c) => items.push({ isGodfather: false, card: c }));

      const n = items.length;
      if (n === 0) return;

      const { lootClickable, bannedCategory, selectedLootIds } = this.interactiveState;

      items.forEach((item, idx) => {
        const { group, halo, hitbox } = this._create3DLootMesh(item.card, item.isGodfather);
        // Neat circular/grid cluster in the center of the felt
        let x = 0;
        let z = 0;
        if (n === 1) {
          x = 0; z = 0;
        } else if (idx === 0 && item.isGodfather) {
          x = 0; z = 0;
        } else {
          const ringIdx = items[0].isGodfather ? idx - 1 : idx;
          const ringTotal = items[0].isGodfather ? n - 1 : n;
          const a = (ringIdx / Math.max(1, ringTotal)) * Math.PI * 2 - Math.PI / 2;
          const r = ringTotal <= 4 ? 1.55 : 2.15;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }

        group.position.set(x, 0.11, z);
        group.rotation.y = Math.atan2(-x, -z);

        const banned = Boolean(lootClickable && bannedCategory && item.card.type === bannedCategory);
        const selected = selectedLootIds.includes(item.card.id);
        const clickable = Boolean(lootClickable && !banned);

        if (selected) {
          halo.material.color.setHex(0x2ecc71);
          halo.material.opacity = 0.95;
        } else if (clickable) {
          halo.material.color.setHex(0xffd875);
          halo.material.opacity = 0.45;
        } else if (banned) {
          group.scale.setScalar(0.75);
          halo.material.color.setHex(0xe74c3c);
          halo.material.opacity = 0.35;
        }

        hitbox.userData = {
          kind: "loot",
          lootId: item.card.id,
          isGodfather: item.isGodfather,
          clickable,
          label: item.card.label,
        };

        this.lootGroup.add(group);
        this.lootMeshes.push({
          group,
          halo,
          hitbox,
          card: item.card,
          isGodfather: item.isGodfather,
          clickable,
          selected,
          baseY: 0.11,
          phaseOffset: idx * 0.7,
        });
      });
    }

    // Dramatic 3D Shootout FX (muzzle flash, sparks, camera shake!)
    triggerShootoutFX(events) {
      if (!this.ready || !events) return;
      const THREE = this.THREE;
      let anyBang = false;

      events.forEach((ev) => {
        if (ev.outcome !== "BANG") return;
        anyBang = true;
        const shooter = this.playerMeshes.get(ev.shooter_id);
        const target = this.playerMeshes.get(ev.target_id);
        if (!shooter || !target) return;

        // Spawn burst of glowing 3D sparks at target!
        const origin = target.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
        for (let i = 0; i < 18; i++) {
          const spark = new THREE.Mesh(
            new THREE.SphereGeometry(0.085, 6, 6),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff5e57 : 0xffd875 })
          );
          spark.position.copy(origin);
          const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 7,
            Math.random() * 5 + 1.5,
            (Math.random() - 0.5) * 7
          );
          this.fxGroup.add(spark);
          this.fxParticles.push({ mesh: spark, vel, life: 0.85 });
        }

        // Muzzle flash light at shooter!
        const flash = new THREE.PointLight(0xffaa33, 5.0, 7);
        flash.position.copy(shooter.root.position).add(new THREE.Vector3(0, 1.5, 0));
        this.fxGroup.add(flash);
        this.fxParticles.push({ light: flash, life: 0.25 });
      });

      if (anyBang) {
        this.shakeTime = 0.42;
      }
    }

    // Project 3D world positions to 2D overlay coordinates for crisp nameplates
    getProjectedSeatPositions() {
      if (!this.ready) return new Map();
      const THREE = this.THREE;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      const out = new Map();
      for (const [pid, entry] of this.playerMeshes.entries()) {
        const pos = entry.root.position.clone().add(new THREE.Vector3(0, 2.95, 0));
        pos.project(this.camera);
        const sx = (pos.x * 0.5 + 0.5) * w;
        const sy = (-pos.y * 0.5 + 0.5) * h;
        out.set(pid, { x: sx, y: sy, visible: pos.z < 1 });
      }
      return out;
    }

    resetCamera() {
      this.targetCamYaw = 0;
      this.targetCamPitch = 0.68;
      this.targetCamDist = 15.6;
    }

    _updateCameraPosition(instant = false) {
      const lerp = instant ? 1 : 0.12;
      this.camYaw += (this.targetCamYaw - this.camYaw) * lerp;
      this.camPitch += (this.targetCamPitch - this.camPitch) * lerp;
      this.camDist += (this.targetCamDist - this.camDist) * lerp;

      const x = Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      const y = Math.sin(this.camPitch) * this.camDist + 0.6;
      const z = Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;

      this.camera.position.set(x, y, z);
      if (this.shakeTime > 0) {
        this.camera.position.x += (Math.random() - 0.5) * 0.35;
        this.camera.position.y += (Math.random() - 0.5) * 0.25;
      }
      this.camera.lookAt(0, 0.55, 0.2);
    }

    _bindEvents() {
      const el = this.canvas;

      el.addEventListener("pointerdown", (e) => {
        this.isDragging = true;
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.lastDrag = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener("pointermove", (e) => {
        const rect = el.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        if (this.isDragging) {
          const dx = e.clientX - this.lastDrag.x;
          const dy = e.clientY - this.lastDrag.y;
          this.lastDrag = { x: e.clientX, y: e.clientY };
          this.targetCamYaw -= dx * 0.0065;
          this.targetCamPitch = Math.max(0.28, Math.min(1.28, this.targetCamPitch + dy * 0.0055));
        }
      });

      window.addEventListener("pointerup", (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
        if (moved < 6) {
          this._handleCanvasClick(e);
        }
      });

      el.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.targetCamDist = Math.max(10.5, Math.min(22.0, this.targetCamDist + e.deltaY * 0.01));
        },
        { passive: false }
      );

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }

    _handleCanvasClick(e) {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera({ x: nx, y: ny }, this.camera);

      const targets = [];
      for (const entry of this.playerMeshes.values()) targets.push(entry.hitbox);
      for (const lm of this.lootMeshes) targets.push(lm.hitbox);

      const hits = this.raycaster.intersectObjects(targets, false);
      if (!hits.length) return;
      const data = hits[0].object.userData;
      if (data.kind === "seat" && this.callbacks.onSeatClick) {
        this.callbacks.onSeatClick(data.playerId);
      } else if (data.kind === "loot" && data.clickable && this.callbacks.onLootClick) {
        this.callbacks.onLootClick(data.lootId, data.isGodfather);
      }
    }

    resize() {
      if (!this.ready) return;
      const w = Math.max(200, this.container.clientWidth);
      const h = Math.max(200, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const t = this.clock.elapsedTime;

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      // Animate cats smoothly (idle breathing, gun aim slew, duck/shot tilt)
      for (const entry of this.playerMeshes.values()) {
        entry.currentTilt += (entry.targetTilt - entry.currentTilt) * Math.min(1, dt * 9);
        entry.bodyGroup.rotation.x = entry.currentTilt;

        if (entry.player && entry.player.alive && entry.player.standing) {
          entry.bodyGroup.position.y = Math.sin(t * 2.4 + entry.baseAngle) * 0.035;
        } else {
          entry.bodyGroup.position.y = 0;
        }

        // Smooth gun aiming rotation
        let diff = entry.targetGunYaw - entry.currentGunYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.currentGunYaw += diff * Math.min(1, dt * 10);
        entry.gunPivot.rotation.y = entry.currentGunYaw;

        // Spin Godfather crown gently
        if (entry.crown.visible) {
          entry.crown.rotation.y = t * 1.2;
          entry.crown.position.y = 2.75 + Math.sin(t * 3) * 0.06;
        }
      }

      // Animate 3D loot items (diamonds spin, hovered/selected float)
      for (const lm of this.lootMeshes) {
        if (lm.card.type === "diamond" || lm.isGodfather) {
          lm.group.rotation.y += dt * 1.2;
        }
        const lift = lm.selected ? 0.32 : lm.clickable ? Math.sin(t * 3.2 + lm.phaseOffset) * 0.06 + 0.06 : 0;
        lm.group.position.y = lm.baseY + lift;
      }

      // Update dust & shootout particles
      if (this.dustPoints) {
        this.dustPoints.rotation.y = t * 0.03;
      }
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const fx = this.fxParticles[i];
        fx.life -= dt;
        if (fx.life <= 0) {
          if (fx.mesh) {
            this.fxGroup.remove(fx.mesh);
            fx.mesh.geometry.dispose();
            fx.mesh.material.dispose();
          }
          if (fx.light) this.fxGroup.remove(fx.light);
          this.fxParticles.splice(i, 1);
          continue;
        }
        if (fx.mesh) {
          fx.vel.y -= 12 * dt;
          fx.mesh.position.addScaledVector(fx.vel, dt);
          fx.mesh.scale.setScalar(Math.max(0.05, fx.life));
        }
        if (fx.light) {
          fx.light.intensity = fx.life * 20;
        }
      }

      // Hover cursor feedback
      if (!this.isDragging) {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const targets = [];
        for (const entry of this.playerMeshes.values()) {
          if (this.interactiveState.clickableSeats.has(entry.player?.id)) targets.push(entry.hitbox);
        }
        for (const lm of this.lootMeshes) {
          if (lm.clickable) targets.push(lm.hitbox);
        }
        const hits = this.raycaster.intersectObjects(targets, false);
        this.canvas.style.cursor = hits.length ? "pointer" : "grab";
      } else {
        this.canvas.style.cursor = "grabbing";
      }

      this._updateCameraPosition(false);
      this.renderer.render(this.scene, this.camera);

      // Update 2D floating nameplates locked to 3D cat heads!
      if (this.callbacks.onFrameProject) {
        this.callbacks.onFrameProject(this.getProjectedSeatPositions());
      }
    }
  }

  window.PatiScene3D = PatiScene3D;
})();
