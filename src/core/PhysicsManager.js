/**
 * AgroVerse VR — Rapier3D Physics Engine Integration
 * Provides deterministic rigid-body simulation, ground colliders, player capsule controller,
 * vehicle physics, and VR grab constraints.
 */

import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

export class PhysicsManager {
  constructor() {
    this.RAPIER = null;
    this.world = null;
    this.isReady = false;

    // Rigid bodies registry
    this.bodies = new Map(); // id -> { body, mesh, sync }
    this.colliders = new Map();

    // Fixed timestep settings
    this.fixedDeltaTime = 1 / 60;
    this.accumulator = 0;
  }

  async init() {
    try {
      await RAPIER.init();
      this.RAPIER = RAPIER;
      this.world = new RAPIER.World({ x: 0.0, y: -9.81, z: 0.0 });
      this.isReady = true;

      // Add infinite farm ground plane collider at Y = 0
      this.createGroundCollider();
      console.log('Rapier3D Physics initialized successfully');
      return true;
    } catch (err) {
      console.warn('Physics initialization fallback:', err);
      return false;
    }
  }

  createGroundCollider() {
    if (!this.world) return;
    const groundDesc = this.RAPIER.ColliderDesc.cuboid(300.0, 1.0, 300.0)
      .setTranslation(0.0, -1.0, 0.0)
      .setFriction(0.85)
      .setRestitution(0.0);
    this.world.createCollider(groundDesc);
  }

  createPlayerController(initialPosition = new THREE.Vector3(0, 1.6, 5)) {
    if (!this.world) return null;

    // Character capsule: halfHeight 0.5, radius 0.35 -> total height 1.7m
    const bodyDesc = this.RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(initialPosition.x, initialPosition.y, initialPosition.z);
    const body = this.world.createRigidBody(bodyDesc);

    const colliderDesc = this.RAPIER.ColliderDesc.capsule(0.5, 0.35)
      .setFriction(0.2);
    const collider = this.world.createCollider(colliderDesc, body);

    const characterController = this.world.createCharacterController(0.05);
    characterController.enableAutostep(0.3, 0.2, true);
    characterController.enableSnapToGround(0.3);

    return { body, collider, controller: characterController };
  }

  createVehicleBody(mesh, width = 2.4, height = 2.8, depth = 4.8, mass = 4500) {
    if (!this.world) return null;

    const pos = mesh.position;
    const bodyDesc = this.RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y + height * 0.5, pos.z)
      .setCanSleep(false)
      .setLinearDamping(0.8)
      .setAngularDamping(2.0);

    const body = this.world.createRigidBody(bodyDesc);

    // Simplified box collider for vehicle chassis
    const colliderDesc = this.RAPIER.ColliderDesc.cuboid(width * 0.5, height * 0.45, depth * 0.5)
      .setMass(mass)
      .setFriction(0.7)
      .setRestitution(0.05);

    const collider = this.world.createCollider(colliderDesc, body);

    this.bodies.set(mesh.uuid, { body, mesh, sync: true });
    return { body, collider };
  }

  createStaticBoxCollider(position, size, rotation = null) {
    if (!this.world) return null;
    const colliderDesc = this.RAPIER.ColliderDesc.cuboid(size.x * 0.5, size.y * 0.5, size.z * 0.5)
      .setTranslation(position.x, position.y, position.z);
    
    if (rotation) {
      colliderDesc.setRotation(rotation);
    }
    return this.world.createCollider(colliderDesc);
  }

  update(delta) {
    if (!this.isReady || !this.world) return;

    this.accumulator += Math.min(delta, 0.1);
    while (this.accumulator >= this.fixedDeltaTime) {
      this.world.step();
      this.accumulator -= this.fixedDeltaTime;
    }

    // Sync dynamic rigid bodies to Three.js meshes
    this.bodies.forEach(({ body, mesh, sync }) => {
      if (sync && mesh && body) {
        const translation = body.translation();
        const rotation = body.rotation();
        mesh.position.set(translation.x, translation.y, translation.z);
        mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    });
  }
}
