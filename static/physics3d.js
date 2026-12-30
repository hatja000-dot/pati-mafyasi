/**
 * Pati Mafyası — 3D Physics Engine (Rigid-Body + Spring-Damper + Analytical 2-Bone IK)
 * Zero-dependency deterministic sub-stepped physics tailored for Three.js r147+.
 *
 * Components:
 *  - SpringValue: 1D 2nd-order damped harmonic oscillator (mass-spring-damper)
 *  - SpringVector3: 3D position spring-damper with linear impulses
 *  - SpringQuaternion: Shortest-arc orientation spring-damper with angular torque impulses
 *  - RigidBody3D: 6-DOF rigid body with multi-point tabletop & mahogany rim collision solver
 *                 (normal restitution, Coulomb tangential friction, torque transfer, sleep detection)
 *  - solveTwoBoneIK: Exact analytical 2-bone Inverse Kinematics for FPS cat arm & paw rig
 */

(function () {
  class SpringValue {
    constructor(initial = 0, omega = 18, zeta = 0.78) {
      this.value = initial;
      this.velocity = 0;
      this.target = initial;
      this.omega = omega;
      this.zeta = zeta;
    }

    snap(v) {
      this.value = v;
      this.target = v;
      this.velocity = 0;
    }

    impulse(dv) {
      this.velocity += dv;
    }

    step(dt) {
      const sub = dt > 0.016 ? 2 : 1;
      const h = dt / sub;
      const w2 = this.omega * this.omega;
      const twoZW = 2 * this.zeta * this.omega;
      for (let i = 0; i < sub; i++) {
        const accel = w2 * (this.target - this.value) - twoZW * this.velocity;
        this.velocity += accel * h;
        this.value += this.velocity * h;
      }
      return this.value;
    }
  }

  class SpringVector3 {
    constructor(THREE, initialVec = null, omega = 20, zeta = 0.75) {
      this.THREE = THREE;
      this.value = initialVec ? initialVec.clone() : new THREE.Vector3();
      this.target = this.value.clone();
      this.velocity = new THREE.Vector3();
      this.omega = omega;
      this.zeta = zeta;
      this._tmp = new THREE.Vector3();
    }

    snap(vec) {
      this.value.copy(vec);
      this.target.copy(vec);
      this.velocity.set(0, 0, 0);
    }

    impulse(dv) {
      this.velocity.add(dv);
    }

    step(dt) {
      const sub = dt > 0.016 ? 2 : 1;
      const h = dt / sub;
      const w2 = this.omega * this.omega;
      const twoZW = 2 * this.zeta * this.omega;
      for (let i = 0; i < sub; i++) {
        this._tmp
          .subVectors(this.target, this.value)
          .multiplyScalar(w2)
          .addScaledVector(this.velocity, -twoZW);
        this.velocity.addScaledVector(this._tmp, h);
        this.value.addScaledVector(this.velocity, h);
      }
      return this.value;
    }
  }

  class SpringQuaternion {
    constructor(THREE, initialQuat = null, omega = 22, zeta = 0.72) {
      this.THREE = THREE;
      this.value = initialQuat ? initialQuat.clone() : new THREE.Quaternion();
      this.target = this.value.clone();
      this.angularVelocity = new THREE.Vector3();
      this.omega = omega;
      this.zeta = zeta;
      this._qErr = new THREE.Quaternion();
      this._qInv = new THREE.Quaternion();
      this._dq = new THREE.Quaternion();
      this._axis = new THREE.Vector3();
    }

    snap(q) {
      this.value.copy(q).normalize();
      this.target.copy(q).normalize();
      this.angularVelocity.set(0, 0, 0);
    }

    angularImpulse(dw) {
      this.angularVelocity.add(dw);
    }

    step(dt) {
      const sub = dt > 0.016 ? 2 : 1;
      const h = dt / sub;
      const w2 = this.omega * this.omega;
      const twoZW = 2 * this.zeta * this.omega;

      for (let i = 0; i < sub; i++) {
        // qErr = target * inverse(current) in world space
        this._qInv.copy(this.value).invert();
        this._qErr.multiplyQuaternions(this.target, this._qInv).normalize();
        // Enforce shortest arc
        if (this._qErr.w < 0) {
          this._qErr.set(-this._qErr.x, -this._qErr.y, -this._qErr.z, -this._qErr.w);
        }
        const sinHalf = Math.hypot(this._qErr.x, this._qErr.y, this._qErr.z);
        if (sinHalf > 1e-5) {
          const angle = 2 * Math.atan2(sinHalf, Math.min(1, Math.max(-1, this._qErr.w)));
          this._axis.set(this._qErr.x / sinHalf, this._qErr.y / sinHalf, this._qErr.z / sinHalf);
          // Spring torque acceleration
          this.angularVelocity.x += (w2 * this._axis.x * angle - twoZW * this.angularVelocity.x) * h;
          this.angularVelocity.y += (w2 * this._axis.y * angle - twoZW * this.angularVelocity.y) * h;
          this.angularVelocity.z += (w2 * this._axis.z * angle - twoZW * this.angularVelocity.z) * h;
        } else {
          this.angularVelocity.multiplyScalar(Math.max(0, 1 - twoZW * h));
        }

        // Exponential map integration: q_new = exp(0.5 * w * h) * q
        const speed = this.angularVelocity.length();
        if (speed > 1e-6) {
          const halfTheta = 0.5 * speed * h;
          const s = Math.sin(halfTheta) / speed;
          this._dq.set(
            this.angularVelocity.x * s,
            this.angularVelocity.y * s,
            this.angularVelocity.z * s,
            Math.cos(halfTheta)
          );
          this.value.premultiply(this._dq).normalize();
        }
      }
      return this.value;
    }
  }

  /**
   * 6-DOF Rigid Body with multi-point tabletop & mahogany rim collision solver.
   * Designed for revolvers, loot props, and physical tabletop objects.
   */
  class RigidBody3D {
    constructor(THREE, opts = {}) {
      this.THREE = THREE;
      this.position = (opts.position ? opts.position.clone() : new THREE.Vector3());
      this.velocity = new THREE.Vector3();
      this.quaternion = (opts.quaternion ? opts.quaternion.clone() : new THREE.Quaternion());
      this.angularVelocity = new THREE.Vector3();

      this.mass = opts.mass ?? 1.15;
      this.invMass = this.mass > 0 ? 1 / this.mass : 0;

      // Principal local inertia tensor (box/revolver-like)
      const ix = opts.inertia?.x ?? 0.085;
      const iy = opts.inertia?.y ?? 0.14;
      const iz = opts.inertia?.z ?? 0.055;
      this.invInertiaLocal = new THREE.Vector3(1 / ix, 1 / iy, 1 / iz);

      this.gravity = opts.gravity ?? -19.5;
      this.restitution = opts.restitution ?? 0.24; // Felt absorbs most energy with subtle realistic bounce
      this.friction = opts.friction ?? 0.74;       // Felt table cloth friction
      this.linearDamping = opts.linearDamping ?? 0.85;
      this.angularDamping = opts.angularDamping ?? 2.4;

      // Multi-point local collider: [{ pos: Vector3, radius: number }]
      this.colliders = opts.colliders || [
        { pos: new THREE.Vector3(0, 0, 0), radius: 0.08 },
      ];

      // Table geometry constants matching scene3d.js
      this.feltY = opts.feltY ?? 0.092;
      this.feltRadius = opts.feltRadius ?? 6.80;
      this.rimMajorRadius = opts.rimMajorRadius ?? 7.32;
      this.rimMinorRadius = opts.rimMinorRadius ?? 0.42;
      this.rimY = opts.rimY ?? 0.08;

      this.active = true;
      this.sleeping = false;
      this.sleepTimer = 0;
      this.onImpact = opts.onImpact || null;
      this._impactCooldown = 0;

      // Scratch math objects (zero per-frame GC allocations)
      this._r = new THREE.Vector3();
      this._wp = new THREE.Vector3();
      this._vp = new THREE.Vector3();
      this._wxR = new THREE.Vector3();
      this._n = new THREE.Vector3();
      this._t = new THREE.Vector3();
      this._rxn = new THREE.Vector3();
      this._rxt = new THREE.Vector3();
      this._imp = new THREE.Vector3();
      this._angImp = new THREE.Vector3();
      this._dq = new THREE.Quaternion();
      this._rotMat = new THREE.Matrix3();
      this._invIWorld = new THREE.Matrix3();
    }

    wake() {
      this.sleeping = false;
      this.sleepTimer = 0;
    }

    setPose(pos, quat, vel = null, angVel = null) {
      this.position.copy(pos);
      this.quaternion.copy(quat).normalize();
      if (vel) this.velocity.copy(vel);
      else this.velocity.set(0, 0, 0);
      if (angVel) this.angularVelocity.copy(angVel);
      else this.angularVelocity.set(0, 0, 0);
      this.wake();
    }

    _computeWorldInvInertia() {
      // I_world^-1 = R * diag(invInertiaLocal) * R^T
      const m4 = new this.THREE.Matrix4().makeRotationFromQuaternion(this.quaternion);
      const e = m4.elements;
      const r00 = e[0], r10 = e[1], r20 = e[2];
      const r01 = e[4], r11 = e[5], r21 = e[6];
      const r02 = e[8], r12 = e[9], r22 = e[10];
      const ix = this.invInertiaLocal.x;
      const iy = this.invInertiaLocal.y;
      const iz = this.invInertiaLocal.z;

      const a00 = r00 * r00 * ix + r01 * r01 * iy + r02 * r02 * iz;
      const a01 = r00 * r10 * ix + r01 * r11 * iy + r02 * r12 * iz;
      const a02 = r00 * r20 * ix + r01 * r21 * iy + r02 * r22 * iz;
      const a11 = r10 * r10 * ix + r11 * r11 * iy + r12 * r12 * iz;
      const a12 = r10 * r20 * ix + r11 * r21 * iy + r12 * r22 * iz;
      const a22 = r20 * r20 * ix + r21 * r21 * iy + r22 * r22 * iz;

      this._invIWorld.set(
        a00, a01, a02,
        a01, a11, a12,
        a02, a12, a22
      );
    }

    _applyContact(worldPoint, normal, penetration, isRim) {
      this._r.subVectors(worldPoint, this.position);

      // Positional correction (Baumgarte-style projection to stop sinking)
      const slop = 0.0015;
      if (penetration > slop) {
        this.position.addScaledVector(normal, (penetration - slop) * 0.72);
      }

      // Point velocity: v_p = v + omega x r
      this._wxR.crossVectors(this.angularVelocity, this._r);
      this._vp.addVectors(this.velocity, this._wxR);

      const vn = this._vp.dot(normal);
      if (vn >= 0) return; // Separating

      // Effective mass along normal
      this._rxn.crossVectors(this._r, normal);
      const angTermVec = this._rxn.clone().applyMatrix3(this._invIWorld);
      const invMassEff = this.invMass + this._rxn.dot(angTermVec);
      if (invMassEff <= 1e-8) return;

      // Restitution drops to 0 for very low impact speeds to prevent micro-jitter
      const e = Math.abs(vn) < 0.75 ? 0 : this.restitution;
      const jn = (-(1 + e) * vn) / invMassEff;

      // Apply normal impulse
      this._imp.copy(normal).multiplyScalar(jn);
      this.velocity.addScaledVector(this._imp, this.invMass);
      this._angImp.crossVectors(this._r, this._imp).applyMatrix3(this._invIWorld);
      this.angularVelocity.add(this._angImp);

      // Impact audio callback
      const impactSpeed = -vn;
      if (impactSpeed > 0.65 && this._impactCooldown <= 0 && this.onImpact) {
        this.onImpact(impactSpeed, isRim);
        this._impactCooldown = 0.075;
      }

      // Coulomb tangential friction
      this._wxR.crossVectors(this.angularVelocity, this._r);
      this._vp.addVectors(this.velocity, this._wxR);
      this._t.copy(this._vp).addScaledVector(normal, -this._vp.dot(normal));
      const vt = this._t.length();
      if (vt > 1e-5) {
        this._t.divideScalar(vt);
        this._rxt.crossVectors(this._r, this._t);
        const angTanVec = this._rxt.clone().applyMatrix3(this._invIWorld);
        const invMassTan = this.invMass + this._rxt.dot(angTanVec);
        if (invMassTan > 1e-8) {
          let jt = -vt / invMassTan;
          const maxF = this.friction * jn;
          jt = Math.max(-maxF, Math.min(maxF, jt));

          this._imp.copy(this._t).multiplyScalar(jt);
          this.velocity.addScaledVector(this._imp, this.invMass);
          this._angImp.crossVectors(this._r, this._imp).applyMatrix3(this._invIWorld);
          this.angularVelocity.add(this._angImp);
        }
      }
    }

    step(dt) {
      if (!this.active || this.sleeping) return;
      if (this._impactCooldown > 0) this._impactCooldown -= dt;

      const subSteps = 4;
      const h = Math.min(dt, 0.05) / subSteps;

      for (let s = 0; s < subSteps; s++) {
        // Gravity
        this.velocity.y += this.gravity * h;

        // Exponential damping
        const linDamp = Math.exp(-this.linearDamping * h);
        const angDamp = Math.exp(-this.angularDamping * h);
        this.velocity.multiplyScalar(linDamp);
        this.angularVelocity.multiplyScalar(angDamp);

        // Semi-implicit Euler integration
        this.position.addScaledVector(this.velocity, h);

        const angSpeed = this.angularVelocity.length();
        if (angSpeed > 1e-6) {
          const halfTheta = 0.5 * angSpeed * h;
          const k = Math.sin(halfTheta) / angSpeed;
          this._dq.set(
            this.angularVelocity.x * k,
            this.angularVelocity.y * k,
            this.angularVelocity.z * k,
            Math.cos(halfTheta)
          );
          this.quaternion.premultiply(this._dq).normalize();
        }

        this._computeWorldInvInertia();

        // Collide all local contact points against felt tabletop & mahogany rim
        let anyContact = false;
        for (let i = 0; i < this.colliders.length; i++) {
          const c = this.colliders[i];
          this._wp.copy(c.pos).applyQuaternion(this.quaternion).add(this.position);

          const radialDist = Math.hypot(this._wp.x, this._wp.z);

          // 1) Emerald felt surface plane
          if (radialDist <= this.feltRadius + 0.55) {
            const feltFloor = this.feltY + c.radius;
            if (this._wp.y < feltFloor) {
              const pen = feltFloor - this._wp.y;
              this._n.set(0, 1, 0);
              this._applyContact(this._wp, this._n, pen, false);
              anyContact = true;
            }
          }

          // 2) Raised mahogany torus rim (keeps gun cleanly on the table)
          if (radialDist > this.feltRadius - 0.35 && radialDist < this.rimMajorRadius + this.rimMinorRadius + 0.6) {
            const rx = (this._wp.x / Math.max(0.001, radialDist)) * this.rimMajorRadius;
            const rz = (this._wp.z / Math.max(0.001, radialDist)) * this.rimMajorRadius;
            const dx = this._wp.x - rx;
            const dy = this._wp.y - this.rimY;
            const dz = this._wp.z - rz;
            const distToCore = Math.hypot(dx, dy, dz);
            const minDist = this.rimMinorRadius + c.radius;
            if (distToCore < minDist && distToCore > 1e-5) {
              this._n.set(dx / distToCore, dy / distToCore, dz / distToCore);
              this._applyContact(this._wp, this._n, minDist - distToCore, true);
              anyContact = true;
            }
          }
        }

        // Sleep detection when settled cleanly on the table
        if (anyContact && this.velocity.lengthSq() < 0.0018 && this.angularVelocity.lengthSq() < 0.008) {
          this.sleepTimer += h;
          if (this.sleepTimer > 0.28) {
            this.velocity.set(0, 0, 0);
            this.angularVelocity.set(0, 0, 0);
            this.sleeping = true;
            break;
          }
        } else {
          this.sleepTimer = 0;
        }
      }
    }
  }

  /**
   * Exact analytical 2-Bone Inverse Kinematics solver.
   * Returns { elbow: Vector3, wrist: Vector3 } in the same coordinate space as inputs.
   */
  function solveTwoBoneIK(THREE, shoulder, target, poleDir, upperLen, lowerLen) {
    const toTarget = new THREE.Vector3().subVectors(target, shoulder);
    const maxReach = (upperLen + lowerLen) * 0.996;
    const minReach = Math.abs(upperLen - lowerLen) + 0.02;
    let dist = toTarget.length();
    if (dist < 1e-5) {
      toTarget.set(0, 0, -1);
      dist = minReach;
    }

    const dir = toTarget.clone().divideScalar(dist);
    const clampedDist = Math.max(minReach, Math.min(maxReach, dist));
    const wrist = shoulder.clone().addScaledVector(dir, clampedDist);

    // Law of cosines for shoulder angle
    const cosAngle = Math.max(
      -1,
      Math.min(1, (upperLen * upperLen + clampedDist * clampedDist - lowerLen * lowerLen) / (2 * upperLen * clampedDist))
    );
    const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

    // Orthogonalize pole direction against shoulder->target axis
    const bendDir = poleDir.clone().addScaledVector(dir, -poleDir.dot(dir));
    if (bendDir.lengthSq() < 1e-6) {
      bendDir.set(0, -1, 0).addScaledVector(dir, -dir.y);
    }
    bendDir.normalize();

    const elbow = shoulder
      .clone()
      .addScaledVector(dir, upperLen * cosAngle)
      .addScaledVector(bendDir, upperLen * sinAngle);

    return { elbow, wrist };
  }

  window.PatiPhysics3D = {
    SpringValue,
    SpringVector3,
    SpringQuaternion,
    RigidBody3D,
    solveTwoBoneIK,
  };
})();
