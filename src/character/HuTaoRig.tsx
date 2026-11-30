import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { VRMUtils } from "@pixiv/three-vrm";
import { VRMGLTFLoader, vrmUrl, weaponUrl } from "./vrmLoader";
import * as THREE from "three";
import type { ScrollState } from "../scenes/World";

const boneNames = [
  "head",
  "neck",
  "spine",
  "chest",
  "leftShoulder",
  "rightShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftThumbProximal",
  "leftThumbIntermediate",
  "leftThumbDistal",
  "leftIndexProximal",
  "leftIndexIntermediate",
  "leftIndexDistal",
  "leftMiddleProximal",
  "leftMiddleIntermediate",
  "leftMiddleDistal",
  "leftRingProximal",
  "leftRingIntermediate",
  "leftRingDistal",
  "leftLittleProximal",
  "leftLittleIntermediate",
  "leftLittleDistal",
  "rightThumbProximal",
  "rightThumbIntermediate",
  "rightThumbDistal",
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
  "rightRingProximal",
  "rightRingIntermediate",
  "rightRingDistal",
  "rightLittleProximal",
  "rightLittleIntermediate",
  "rightLittleDistal",
] as const;
type BoneName = (typeof boneNames)[number];
type PoseOffsets = Partial<Record<BoneName, [number, number, number]>>;
const poses: PoseOffsets[] = [
  {
    head: [-0.04, -0.04, 0.08],
    spine: [0, 0, -0.015],
    rightShoulder: [-0.04, 0, -0.05],
    rightUpperArm: [-0.26, 0.02, -0.78],
    rightLowerArm: [-1.05, 0, 0.08],
    rightHand: [0.06, 0, 0.18],
  },
  {
    head: [0.06, -0.05, -0.04],
    spine: [0, 0.02, -0.03],
    leftShoulder: [0.02, 0, 0.04],
    rightShoulder: [0.02, 0, -0.04],
    leftUpperArm: [-0.14, 0.08, 0.18],
    leftLowerArm: [-0.22, 0, 0.06],
    rightUpperArm: [-0.14, -0.08, -0.18],
    rightLowerArm: [-0.22, 0, -0.06],
  },
  {
    head: [-0.08, 0.06, 0.08],
    spine: [0.01, 0, 0.03],
    leftShoulder: [0, 0, 0.08],
    rightShoulder: [0, 0, -0.08],
    leftUpperArm: [-0.5, 0, 0.62],
    leftLowerArm: [-0.88, 0, 0.08],
    rightUpperArm: [-0.48, 0, -0.62],
    rightLowerArm: [-0.82, 0, -0.08],
  },
  {
    head: [0.1, -0.12, -0.04],
    neck: [0.02, -0.02, 0],
    spine: [0.1, 0, 0.02],
    leftUpperArm: [-0.04, 0, 0.06],
    rightUpperArm: [-0.04, 0, -0.06],
  },
  {
    head: [-0.08, 0.02, 0.04],
    spine: [0, 0, -0.015],
    leftShoulder: [-0.03, 0, 0.08],
    leftUpperArm: [-0.46, 0.03, 0.68],
    leftLowerArm: [-0.72, 0, 0.04],
    rightUpperArm: [-0.12, 0, -0.1],
  },
  {
    head: [-0.06, -0.06, -0.06],
    spine: [0, 0, -0.04],
    rightShoulder: [0, 0, -0.1],
    rightUpperArm: [-0.32, 0.02, -0.48],
    rightLowerArm: [-0.78, 0, 0.06],
    leftUpperArm: [-0.3, 0, 0.4],
    leftLowerArm: [-0.5, 0, 0.06],
  },
  {
    head: [-0.12, 0.02, -0.08],
    spine: [-0.08, 0, -0.13],
    rightShoulder: [-0.04, 0, -0.1],
    leftShoulder: [-0.04, 0, 0.1],
    rightUpperArm: [-0.55, 0, -0.72],
    rightLowerArm: [-0.72, 0, 0.1],
    leftUpperArm: [-0.46, 0, 0.7],
    leftLowerArm: [-0.58, 0, -0.06],
  },
  {
    head: [0.02, -0.1, 0.08],
    spine: [0, 0, 0.015],
    rightUpperArm: [-0.26, 0.02, -0.76],
    rightLowerArm: [-1.0, 0, 0.08],
    rightHand: [0.06, 0, 0.18],
  },
];
export function HuTaoRig({
  story,
  onReady,
}: {
  story: React.MutableRefObject<ScrollState>;
  onReady: () => void;
}) {
  const gltf = useLoader(VRMGLTFLoader, vrmUrl);
  const weapon = useGLTF(weaponUrl);
  const vrm = gltf.userData.vrm as any;
  const group = useRef<THREE.Group>(null);
  const hand = useMemo(
    () => vrm?.humanoid?.getRawBoneNode("rightHand") as THREE.Bone | undefined,
    [vrm],
  );
  const baseRotations = useRef<Partial<Record<BoneName, THREE.Quaternion>>>({});
  const bones = useRef<Partial<Record<BoneName, THREE.Object3D>>>({});
  const weaponRoot = useMemo(() => weapon.scene.clone(true), [weapon.scene]);
  const weaponAnchor = useRef<THREE.Group>(null);
  const calibrated = useRef(false);

  useEffect(() => {
    if (!vrm) return;
    if (
      (vrm.meta?.metaVersion === "0" || vrm.meta?.version === "0") &&
      !vrm.scene.userData.vrm0Rotated
    ) {
      VRMUtils.rotateVRM0(vrm);
      vrm.scene.userData.vrm0Rotated = true;
    }
    vrm.scene.traverse((o: THREE.Object3D) => {
      if ((o as THREE.Mesh).isMesh) {
        o.frustumCulled = false;
      }
    });
    for (const name of boneNames) {
      const bone = vrm.humanoid.getNormalizedBoneNode(name);
      if (bone) {
        bones.current[name] = bone;
        baseRotations.current[name] = bone.quaternion.clone();
      }
    }
    if (hand && weaponAnchor.current && !calibrated.current) {
      // The source GLB's longest bounds axis is X; turn that pole axis upright,
      // then calibrate the cloned model at the right-hand grip without touching source data.
      weaponRoot.rotation.z = Math.PI / 2;
      weaponRoot.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(weaponRoot);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const longest = Math.max(size.x, size.y, size.z) || 1;
      weaponRoot.position.set(
        -center.x,
        -bounds.min.y - longest * 0.16,
        -center.z,
      );
      weaponRoot.scale.setScalar(1.75 / longest);
      weaponAnchor.current.position.set(0, 0.035, 0.035);
      weaponAnchor.current.add(weaponRoot);
      hand.add(weaponAnchor.current);
      hand.updateWorldMatrix(true, true);
      // The model's shaft is vertical in GLB space. Counter the resting palm orientation
      // once so it reads upright, while subsequent arm motion still carries the staff.
      weaponAnchor.current.quaternion.copy(
        hand.getWorldQuaternion(new THREE.Quaternion()).invert(),
      );
      calibrated.current = true;
    }
    onReady();
    return () => {
      for (const name of boneNames) delete bones.current[name];
    };
  }, [vrm, gltf.scene, hand, weaponRoot, onReady]);

  useFrame((state, delta) => {
    if (!vrm || !group.current) return;
    const p = THREE.MathUtils.clamp(story.current.progress, 0, 1);
    const scaled = p * (poses.length - 1);
    const index = Math.min(poses.length - 1, Math.floor(scaled));
    const localPhase = scaled - index;
    const blend = THREE.MathUtils.smoothstep(scaled - index, 0.04, 0.96);
    const next = poses[Math.min(index + 1, poses.length - 1)];
    const current = poses[index];
    const point =
      index === 2 ? 1 - THREE.MathUtils.smoothstep(localPhase, 0.06, 0.34) : 0;
    const peace =
      index === 2
        ? Math.sin(
            THREE.MathUtils.clamp((localPhase - 0.25) / 0.5, 0, 1) * Math.PI,
          )
        : 0;
    const laugh =
      index === 2
        ? Math.sin(
            THREE.MathUtils.clamp((localPhase - 0.64) / 0.22, 0, 1) * Math.PI,
          )
        : 0;
    const reduced = story.current.reduced ?? false;
    const t = reduced ? 0 : state.clock.elapsedTime;
    const gesture =
      index === 0 || index === 7
        ? Math.sin(t * 2.3)
        : index === 6
          ? Math.sin(t * 3.2) * 0.24
          : 0;

    for (const name of boneNames) {
      const bone = bones.current[name];
      const base = baseRotations.current[name];
      if (!bone || !base) continue;
      const a = current[name] ?? [0, 0, 0];
      const b = next[name] ?? a;
      const euler = new THREE.Euler(
        THREE.MathUtils.lerp(a[0], b[0], blend),
        THREE.MathUtils.lerp(a[1], b[1], blend),
        THREE.MathUtils.lerp(a[2], b[2], blend),
        "XYZ",
      );
      const phase = localPhase;
      const amplitude =
        name === "rightUpperArm" && (index === 0 || index === 7)
          ? gesture * 0.42
          : 0;
      if (name === "rightUpperArm")
        euler.z +=
          amplitude + (index === 2 ? Math.sin(phase * Math.PI * 4) * 0.24 : 0);
      if (
        name === "leftUpperArm" &&
        index === 2 &&
        phase > 0.28 &&
        phase < 0.75
      )
        euler.z += Math.sin(((phase - 0.28) / 0.47) * Math.PI) * 0.16;
      const pointingFinger = name.includes("Index");
      const middleFinger = name.includes("Middle");
      const curledFinger = name.includes("Ring") || name.includes("Little");
      if (pointingFinger) euler.x -= 0.1 * Math.max(point, peace);
      if (middleFinger) {
        euler.x -= 0.09 * peace;
        euler.x += 0.16 * point;
      }
      if (curledFinger) euler.x += 0.2 * Math.max(point, peace);
      if (name.includes("Thumb")) euler.z += 0.09 * Math.max(point, peace);
      if (name === "head") {
        euler.y += Math.sin(t * 0.62 + index) * 0.035;
        euler.z += Math.sin(t * 0.85) * 0.025;
        euler.z +=
          Math.sin(localPhase * Math.PI * 2) * (index === 2 ? 0.08 : 0);
        euler.x += laugh * 0.18;
      }
      if (name === "spine") {
        euler.z += Math.sin(t * 1.4) * 0.012;
        euler.x += laugh * 0.16;
      }
      if (name === "chest") euler.x += Math.sin(t * 1.4) * 0.014;
      const offset = new THREE.Quaternion().setFromEuler(euler);
      const target = base.clone().multiply(offset);
      bone.quaternion.slerp(target, 1 - Math.exp(-delta * 4.2));
    }
    const blink = Math.max(
      laugh * 0.96,
      Math.pow(Math.max(0, Math.cos(t * 0.72 + 0.8)), 42) * 0.92 +
        Math.pow(Math.max(0, Math.cos(t * 0.37 + 1.5)), 55) * 0.75,
    );
    const em = vrm.expressionManager;
    if (em) {
      const joy =
        index === 2 || index === 0 || index === 7
          ? 0.3 + 0.12 * Math.sin(t * 1.3)
          : index === 6
            ? 0.18
            : 0.1;
      const wink = index === 2 ? peace * 0.92 : 0;
      em.setValue("blink", blink);
      em.setValue("Blink_L", wink);
      em.setValue("Blink_R", blink);
      em.setValue("joy", joy);
      em.setValue("sorrow", index === 3 ? 0.2 : index === 4 ? 0.08 : 0);
      em.setValue("fun", index === 2 ? 0.18 : index === 6 ? 0.22 : 0);
      em.setValue("lookLeft", index === 3 ? 0.18 : 0);
      em.setValue("lookRight", index === 1 || index === 5 ? 0.08 : 0);
    }
    vrm.update(delta);
    const sway = reduced ? 0 : Math.sin(t * 0.7) * 0.018;
    const stageSide = reduced
      ? 0
      : index === 7
        ? 0
        : index % 2 === 1
          ? -0.78
          : 0.78;
    group.current.position.x = THREE.MathUtils.damp(
      group.current.position.x,
      stageSide + sway,
      2.1,
      delta,
    );
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      reduced ? 0 : Math.sin(t * 0.34) * 0.055,
      2,
      delta,
    );
    const weaponTarget = index >= 5 && index <= 6 ? 1 : 0;
    if (weaponAnchor.current)
      weaponAnchor.current.scale.setScalar(
        THREE.MathUtils.damp(
          weaponAnchor.current.scale.x,
          weaponTarget,
          5,
          delta,
        ),
      );
  });

  return (
    <group ref={group} position={[0, 0, 0]} scale={1.28}>
      <primitive object={vrm.scene} />
      <group ref={weaponAnchor} scale={0}>
        <pointLight
          position={[0, 0.85, 0]}
          color="#ff593b"
          intensity={0.55}
          distance={2.8}
          decay={2}
        />
      </group>
    </group>
  );
}
