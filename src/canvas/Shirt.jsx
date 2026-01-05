"use client";

import { useRef, useEffect } from "react";
import { easing } from "maath";
import { useSnapshot } from "valtio";
import { useFrame, useThree } from "@react-three/fiber";
import { Decal, useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";

import state from "../store";

/* =========================
   DRAG + SCALE CONTROLS
========================= */

const Controls = ({ meshRef }) => {
  const snap = useSnapshot(state);
  const { camera, raycaster } = useThree();

  const mode = useRef(null); // "move" | "scale"
  const offset = useRef(new THREE.Vector3());
  const startDistance = useRef(0);
  const startScale = useRef(0);

  const logoCenter = new THREE.Vector3(
    snap.logoPosition[0],
    snap.logoPosition[1],
    snap.logoPosition[2]
  );

  /* ===== MOVE ===== */
  const onMoveDown = (e) => {
    if (!snap.editmode) return;
    e.stopPropagation();

    mode.current = "move";

    raycaster.setFromCamera(e.pointer, camera);
    const hit = raycaster.intersectObject(meshRef.current)[0];
    if (hit) {
      offset.current.copy(logoCenter).sub(hit.point);
    }

    e.target.setPointerCapture(e.pointerId);
  };

  /* ===== SCALE ===== */
  const onScaleDown = (e) => {
    if (!snap.editmode) return;
    e.stopPropagation();

    mode.current = "scale";

    raycaster.setFromCamera(e.pointer, camera);
    const hit = raycaster.intersectObject(meshRef.current)[0];

    if (hit) {
      startDistance.current = hit.point.distanceTo(logoCenter);
      startScale.current = snap.logoScale;
    }

    e.target.setPointerCapture(e.pointerId);
  };

  const onUp = (e) => {
    mode.current = null;
    e.target.releasePointerCapture(e.pointerId);
  };

  useFrame((r3f) => {
    if (!mode.current) return;

    raycaster.setFromCamera(r3f.pointer, camera);
    const hit = raycaster.intersectObject(meshRef.current)[0];
    if (!hit) return;

    /* MOVE */
    if (mode.current === "move") {
      const p = hit.point.clone().add(offset.current);
      state.logoPosition = [p.x, p.y, p.z];
    }

    /* SCALE */
    if (mode.current === "scale") {
      const d = hit.point.distanceTo(logoCenter);
      const ratio = d / startDistance.current;

      state.logoScale = THREE.MathUtils.clamp(
        startScale.current * ratio,
        0.05,
        0.5
      );
    }
  });

  if (!snap.editmode) return null;

  const size = snap.logoScale * 2.5;
  const h = size / 2;

  return (
    <>
      {/* MOVE HANDLE */}
      <mesh
        position={[...snap.logoPosition.slice(0, 2), snap.logoPosition[2] + 0.01]}
        onPointerDown={onMoveDown}
        onPointerUp={onUp}
      >
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* SCALE HANDLES */}
      {[
        [h, h],
        [-h, h],
        [h, -h],
        [-h, -h],
      ].map(([x, y], i) => (
        <mesh
          key={i}
          position={[
            snap.logoPosition[0] + x,
            snap.logoPosition[1] + y,
            snap.logoPosition[2] + 0.02,
          ]}
          onPointerDown={onScaleDown}
          onPointerUp={onUp}
        >
          <planeGeometry args={[0.025, 0.025]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </>
  );
};

/* =========================
        SHIRT MODEL
========================= */

const Shirt = () => {
  const snap = useSnapshot(state);
  const meshRef = useRef();

  const { nodes, materials } = useGLTF("/shirt_baked.glb");
  const logoTexture = useTexture(snap.logoDecal);
  const fullTexture = useTexture(snap.fullDecal);

  // Flip textures vertically for glTF compatibility
  useEffect(() => {
    if (logoTexture) {
      logoTexture.flipY = false;
      logoTexture.needsUpdate = true;
    }
  }, [logoTexture]);
  
  useEffect(() => {
    if (fullTexture) {
      fullTexture.flipY = false;
      fullTexture.needsUpdate = true;
    }
  }, [fullTexture]);
  useFrame((_, delta) => {
    easing.dampC(materials.lambert1.color, snap.color, 0.25, delta);
  });

  return (
    <group>
      <mesh
        ref={meshRef}
        castShadow
        geometry={nodes.T_Shirt_male.geometry}
        material={materials.lambert1}
        material-roughness={1}
        dispose={null}
      >
        {snap.isFullTexture && (
          <Decal position={[0, 0, 0]} scale={1} map={fullTexture} />
        )}

        {snap.isLogoTexture && (
          <Decal
            position={snap.logoPosition}
            scale={snap.logoScale}
            map={logoTexture}
            depthTest={false}
            depthWrite
          />
        )}
      </mesh>

      {snap.isLogoTexture && <Controls meshRef={meshRef} />}
    </group>
  );
};

export default Shirt;
