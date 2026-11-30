import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HuTaoRig } from "../character/HuTaoRig";

export type ScrollState = {
  progress: number;
  chapter: number;
  reduced?: boolean;
};
const palettes = [
  "#180d15",
  "#291119",
  "#251016",
  "#100d15",
  "#110b1c",
  "#320d16",
  "#3a1119",
  "#201116",
].map((c) => new THREE.Color(c));

function ButterflySwarm({
  story,
}: {
  story: React.MutableRefObject<ScrollState>;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count =
    typeof window !== "undefined" && window.innerWidth < 700 ? 18 : 34;
  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.sin(i * 92.4) * 2.7,
        y: 0.6 + ((i * 1.73) % 3.4),
        z: Math.cos(i * 24.1) * 1.2 - 0.2,
        phase: i * 4.17,
        speed: 0.34 + (i % 7) * 0.045,
        size: 0.035 + (i % 4) * 0.012,
      })),
    [count],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          0, 0, 0, -0.5, 0.42, 0, -0.08, 0.1, 0.04, 0, 0, 0, 0.5, 0.42, 0, 0.08,
          0.1, 0.04, -0.04, -0.12, 0, 0.04, -0.12, 0, 0, 0.12, 0.02,
        ],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const time = story.current.reduced ? 0 : clock.elapsedTime;
    const energy = story.current.chapter >= 4 ? 1.5 : 1;
    data.forEach((b, i) => {
      const flap = Math.sin(time * 13 + b.phase) * 0.3;
      dummy.position.set(
        b.x + Math.sin(time * b.speed + b.phase) * 0.22,
        b.y + Math.sin(time * 0.7 + b.phase) * 0.24,
        b.z + Math.cos(time * 0.4 + b.phase) * 0.16,
      );
      dummy.rotation.set(
        flap,
        time * 0.12 + b.phase,
        Math.sin(time + b.phase) * 0.3,
      );
      const reveal = story.current.chapter >= 3 ? 1 : 0.72;
      dummy.scale.setScalar(b.size * energy * reveal);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count]}>
      <meshBasicMaterial
        color="#ff5266"
        side={THREE.DoubleSide}
        transparent
        opacity={0.88}
      />
    </instancedMesh>
  );
}

function Embers({ story }: { story: React.MutableRefObject<ScrollState> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const count =
    typeof window !== "undefined" && window.innerWidth < 700 ? 45 : 82;
  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.sin(i * 12.73) * 3.7,
        y: (i * 0.83) % 4.6,
        z: Math.cos(i * 9.13) * 2.6,
        phase: i * 1.23,
        size: 0.012 + (i % 4) * 0.006,
      })),
    [count],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const energy =
      story.current.chapter === 6
        ? 2.6
        : story.current.chapter === 5
          ? 1.65
          : 0.65;
    const time = story.current.reduced ? 0 : clock.elapsedTime;
    data.forEach((b, i) => {
      const t = time;
      dummy.position.set(
        b.x + Math.sin(t * 0.5 + b.phase) * 0.13,
        ((b.y + t * (0.12 + (i % 5) * 0.014)) % 4.7) - 0.3,
        b.z + Math.cos(t * 0.3 + b.phase) * 0.14,
      );
      dummy.scale.setScalar(b.size * energy);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 5, 5]} />
      <meshBasicMaterial color="#ff733c" transparent opacity={0.78} />
    </instancedMesh>
  );
}

function GhostCompanion({
  story,
}: {
  story: React.MutableRefObject<ScrollState>;
}) {
  const root = useRef<THREE.Group>(null);
  const veil = useRef<THREE.MeshBasicMaterial>(null);
  const face = useMemo(
    () =>
      new THREE.Shape()
        .moveTo(-0.24, -0.16)
        .quadraticCurveTo(-0.31, 0.26, 0, 0.28)
        .quadraticCurveTo(0.31, 0.26, 0.24, -0.16)
        .quadraticCurveTo(0.17, -0.08, 0.1, -0.16)
        .quadraticCurveTo(0.02, -0.08, -0.05, -0.16)
        .quadraticCurveTo(-0.14, -0.08, -0.24, -0.16),
    [],
  );
  useFrame(({ clock }, delta) => {
    if (!root.current || !veil.current) return;
    const t = story.current.reduced ? 0 : clock.elapsedTime;
    const chap = story.current.chapter;
    const visible = chap === 2 || chap === 4 || chap === 6;
    root.current.visible = true;
    root.current.position.set(
      1.45 + Math.sin(t * 0.8) * 0.12,
      1.4 + Math.sin(t * 1.4) * 0.13,
      -0.05 + Math.cos(t * 0.5) * 0.12,
    );
    root.current.rotation.y = Math.sin(t * 0.8) * 0.17;
    const opacity = THREE.MathUtils.damp(
      veil.current.opacity,
      visible ? 0.78 : 0.02,
      4,
      delta,
    );
    veil.current.opacity = opacity;
    root.current.scale.setScalar(
      THREE.MathUtils.damp(root.current.scale.x, visible ? 1 : 0.001, 4, delta),
    );
  });
  return (
    <group ref={root}>
      <mesh>
        <shapeGeometry args={[face]} />
        <meshBasicMaterial
          ref={veil}
          color="#e8f4ed"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-0.085, 0.02, 0.025]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshBasicMaterial color="#34252b" />
      </mesh>
      <mesh position={[0.085, 0.02, 0.025]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshBasicMaterial color="#34252b" />
      </mesh>
      <mesh position={[0, -0.065, 0.03]}>
        <torusGeometry args={[0.027, 0.006, 5, 14, Math.PI]} />
        <meshBasicMaterial color="#a95a68" />
      </mesh>
      <pointLight color="#c6fbff" intensity={0.45} distance={1.7} />
    </group>
  );
}

function Lantern({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.36, 8]} />
        <meshStandardMaterial
          color="#a73836"
          roughness={0.6}
          emissive="#641a19"
          emissiveIntensity={0.8}
        />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.205, 0.205, 0.025, 8]} />
        <meshStandardMaterial color="#d9a75b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.02, 8]} />
        <meshStandardMaterial color="#d9a75b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.18, 6]} />
        <meshStandardMaterial color="#b99a61" />
      </mesh>
      <pointLight
        position={[0, 0.25, 0.08]}
        color="#ff9b50"
        intensity={1.25}
        distance={3}
        decay={2}
      />
    </group>
  );
}

function FadeGroup({
  story,
  visible,
  children,
}: {
  story: React.MutableRefObject<ScrollState>;
  visible: (chapter: number) => boolean;
  children: React.ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const targetOpacity = visible(story.current.chapter) ? 1 : 0;
    const opacity = story.current.reduced
      ? targetOpacity
      : THREE.MathUtils.damp(
          group.current.userData.opacity ?? 0,
          targetOpacity,
          2.2,
          delta,
        );
    group.current.userData.opacity = opacity;
    group.current.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      materials.forEach((material) => {
        if (material.userData.stageOpacity === undefined) {
          material.userData.stageOpacity = material.opacity;
          material.userData.stageTransparent = material.transparent;
          material.userData.stageDepthWrite = material.depthWrite;
        }
        const baseOpacity = material.userData.stageOpacity as number;
        const nextOpacity = baseOpacity * opacity;
        const wasTransparent = material.transparent;
        material.transparent =
          (material.userData.stageTransparent as boolean) || opacity < 0.999;
        material.opacity = nextOpacity;
        material.depthWrite =
          opacity < 0.999
            ? false
            : (material.userData.stageDepthWrite as boolean);
        if (wasTransparent !== material.transparent)
          material.needsUpdate = true;
      });
    });
  });
  return <group ref={group}>{children}</group>;
}

function Pavilion() {
  const wood = "#382326";
  const trim = "#765044";
  return (
    <group position={[0, 0, -4.2]}>
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[5.6, 2.4, 0.38]} />
        <meshStandardMaterial color={wood} roughness={0.9} />
      </mesh>
      {[-2.35, 2.35].map((x) => (
        <mesh key={x} position={[x, 0.9, 0.25]}>
          <boxGeometry args={[0.18, 2.25, 0.32]} />
          <meshStandardMaterial color={trim} />
        </mesh>
      ))}
      <mesh position={[0, 2.74, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[6.1, 0.14, 0.72]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, 3.2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[3.45, 0.82, 4]} />
        <meshStandardMaterial color="#321b21" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.76, 0.42]}>
        <boxGeometry args={[6.3, 0.12, 0.12]} />
        <meshStandardMaterial color="#a2724a" />
      </mesh>
      {[-1.75, -1.1, -0.45, 0.2, 0.85, 1.5].map((x) => (
        <mesh key={x} position={[x, 1.62, 0.22]}>
          <boxGeometry args={[0.035, 1.8, 0.04]} />
          <meshStandardMaterial color="#765044" />
        </mesh>
      ))}
      <mesh position={[0, 1.38, 0.22]}>
        <boxGeometry args={[1.35, 1.45, 0.08]} />
        <meshStandardMaterial color="#150e13" />
      </mesh>
      <mesh position={[0, 2.5, 0.29]}>
        <boxGeometry args={[1.1, 0.025, 0.025]} />
        <meshBasicMaterial color="#ae7b56" />
      </mesh>
    </group>
  );
}

function DistantLiyue() {
  const buildings = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: (i - 4) * 1.25,
        h: 1.1 + ((i * 7) % 5) * 0.21,
        z: -8.5 - (i % 3) * 0.28,
      })),
    [],
  );
  return (
    <group>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, -0.08, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[0.8, b.h, 0.5]} />
            <meshStandardMaterial
              color={i % 2 ? "#301c27" : "#3b242b"}
              roughness={1}
            />
          </mesh>
          <mesh position={[0, b.h + 0.08, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.69, 0.36, 4]} />
            <meshStandardMaterial color="#24171e" />
          </mesh>
          <mesh position={[0, b.h * 0.58, 0.26]}>
            <boxGeometry args={[0.12, 0.3, 0.015]} />
            <meshBasicMaterial color="#a5533f" transparent opacity={0.45} />
          </mesh>
        </group>
      ))}
      <mesh position={[3.2, 5, -13]}>
        <sphereGeometry args={[0.65, 24, 24]} />
        <meshBasicMaterial color="#e9cbb0" transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

function WuwangTrees() {
  return (
    <group>
      {[-4.1, 3.7, -3.2, 4.7].map((x, i) => (
        <group
          key={i}
          position={[x, 0, -2.5 - (i % 2) * 1.3]}
          scale={0.7 + (i % 3) * 0.16}
        >
          <mesh position={[0, 1.25, 0]}>
            <cylinderGeometry args={[0.12, 0.22, 2.5, 7]} />
            <meshStandardMaterial color="#211922" />
          </mesh>
          {[
            [-0.45, 2.25, 0.1],
            [0.42, 2.55, -0.08],
            [0.02, 3.05, 0.1],
            [-0.3, 3.45, 0],
            [0.4, 3.4, 0.1],
          ].map((p, j) => (
            <mesh
              key={j}
              position={p as [number, number, number]}
              scale={[0.68, 0.92, 0.53]}
            >
              <icosahedronGeometry args={[0.55, 1]} />
              <meshStandardMaterial
                color={j % 2 ? "#251925" : "#30202b"}
                roughness={1}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function BoundaryPlatforms() {
  const stones: [number, number, number][] = [
    [-2.8, 0.22, -1.2],
    [2.7, 0.62, -1.8],
    [-2.1, 1.08, -3.2],
    [2.2, 0.3, -3.5],
  ];
  return (
    <group>
      {stones.map((position, i) => (
        <group key={i} position={position}>
          <mesh>
            <cylinderGeometry
              args={[0.72 - i * 0.06, 0.82 - i * 0.06, 0.15, 7]}
            />
            <meshStandardMaterial
              color="#38202e"
              roughness={0.68}
              emissive="#6e2848"
              emissiveIntensity={0.22}
            />
          </mesh>
          <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.54 - i * 0.05, 0.58 - i * 0.05, 7]} />
            <meshBasicMaterial color="#ca5579" transparent opacity={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PyroHalo({ story }: { story: React.MutableRefObject<ScrollState> }) {
  const halo = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    if (!halo.current) return;
    const chapter = story.current.chapter;
    const visible = chapter === 5 || chapter === 6;
    const target = visible ? (chapter === 6 ? 1.18 : 0.86) : 0.001;
    const scale = THREE.MathUtils.damp(
      halo.current.scale.x,
      target,
      3.5,
      delta,
    );
    halo.current.scale.setScalar(scale);
    const index = story.current.reduced
      ? 0
      : chapter === 7
        ? 0
        : chapter % 2 === 1
          ? -0.78
          : 0.78;
    halo.current.position.x = THREE.MathUtils.damp(
      halo.current.position.x,
      index,
      2,
      delta,
    );
    halo.current.rotation.y = story.current.reduced
      ? 0
      : clock.elapsedTime * 0.13;
  });
  return (
    <group ref={halo} position={[0, 1.16, -0.12]} scale={0.001}>
      <mesh>
        <torusGeometry args={[0.9, 0.012, 7, 72]} />
        <meshBasicMaterial color="#ff583d" transparent opacity={0.75} />
      </mesh>
      <mesh rotation={[0, 0.4, 0]}>
        <torusGeometry args={[1.08, 0.005, 5, 72]} />
        <meshBasicMaterial color="#e7a052" transparent opacity={0.56} />
      </mesh>
      <pointLight color="#ff4d36" intensity={1.35} distance={3.8} decay={2} />
    </group>
  );
}

function MoodLighting({
  story,
}: {
  story: React.MutableRefObject<ScrollState>;
}) {
  const ambient = useRef<THREE.AmbientLight>(null);
  const hemisphere = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const colors = useMemo(
    () => ({
      warmth: new THREE.Color("#ffe3cb"),
      moon: new THREE.Color("#aaa7d9"),
      fire: new THREE.Color("#ff5439"),
      pyro: new THREE.Color("#e64647"),
    }),
    [],
  );
  useFrame((_, delta) => {
    const chapter = story.current.chapter;
    const quiet = chapter === 3 || chapter === 4;
    if (ambient.current)
      ambient.current.intensity = THREE.MathUtils.damp(
        ambient.current.intensity,
        quiet ? 0.68 : 1.15,
        1.4,
        delta,
      );
    if (hemisphere.current)
      hemisphere.current.intensity = THREE.MathUtils.damp(
        hemisphere.current.intensity,
        quiet ? 0.62 : 1.2,
        1.4,
        delta,
      );
    if (key.current) {
      key.current.intensity = THREE.MathUtils.damp(
        key.current.intensity,
        quiet ? 0.82 : 2.1,
        1.4,
        delta,
      );
      key.current.color.lerp(
        quiet ? colors.moon : colors.warmth,
        1 - Math.exp(-delta),
      );
    }
    if (spot.current) {
      const target = chapter === 6 ? 3.8 : quiet ? 0.72 : 2.8;
      spot.current.intensity = THREE.MathUtils.damp(
        spot.current.intensity,
        target,
        1.5,
        delta,
      );
      spot.current.color.lerp(
        chapter === 6 ? colors.fire : colors.pyro,
        1 - Math.exp(-delta),
      );
    }
  });
  return (
    <>
      <ambientLight ref={ambient} intensity={1.15} color="#f1d7c8" />
      <hemisphereLight ref={hemisphere} args={["#ffe3cf", "#30151d", 1.2]} />
      <directionalLight
        ref={key}
        position={[-3, 5, 4]}
        intensity={2.1}
        color="#ffe3cb"
      />
      <spotLight
        ref={spot}
        position={[2, 6, 2]}
        angle={0.45}
        penumbra={0.8}
        intensity={2.8}
        color="#e64647"
      />
      <pointLight
        position={[-3, 2, 1]}
        intensity={1.2}
        color="#e87855"
        distance={8}
      />
    </>
  );
}

function ContactShade({
  story,
}: {
  story: React.MutableRefObject<ScrollState>;
}) {
  const shadow = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, delta) => {
    if (!shadow.current) return;
    const index = story.current.chapter;
    const targetX = story.current.reduced
      ? 0
      : index === 7
        ? 0
        : index % 2 === 1
          ? -0.78
          : 0.78;
    shadow.current.position.x = THREE.MathUtils.damp(
      shadow.current.position.x,
      targetX,
      2.1,
      delta,
    );
    const pulse = story.current.reduced
      ? 0.94
      : 0.94 + Math.sin(clock.elapsedTime * 1.1) * 0.025;
    shadow.current.scale.set(pulse, 0.42 * pulse, 1);
  });
  return (
    <mesh
      ref={shadow}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.068, 0]}
      renderOrder={1}
    >
      <circleGeometry args={[0.72, 40]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={{}}
        vertexShader={
          "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }"
        }
        fragmentShader={
          "varying vec2 vUv; void main(){ float d=distance(vUv,vec2(0.5)); float a=(1.0-smoothstep(0.08,0.5,d))*0.28; gl_FragColor=vec4(0.035,0.012,0.022,a); }"
        }
      />
    </mesh>
  );
}

function SceneColor({ story }: { story: React.MutableRefObject<ScrollState> }) {
  const { scene, camera } = useThree();
  const last = useRef(-1);
  const colors = useMemo(
    () => ({
      bg: new THREE.Color(),
      fog: new THREE.Color(),
      target: new THREE.Color(),
    }),
    [],
  );
  useFrame((_, delta) => {
    const index = story.current.chapter;
    colors.target.copy(palettes[index]);
    if (!scene.background || !(scene.background as THREE.Color).isColor)
      scene.background = new THREE.Color(colors.target);
    colors.bg
      .copy(scene.background as THREE.Color)
      .lerp(colors.target, 1 - Math.exp(-delta * 1.25));
    (scene.background as THREE.Color).copy(colors.bg);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(colors.fog.copy(colors.bg));
      scene.fog.near = THREE.MathUtils.damp(
        scene.fog.near,
        index === 3 || index === 4 ? 3 : 7,
        1.5,
        delta,
      );
      scene.fog.far = THREE.MathUtils.damp(
        scene.fog.far,
        index === 3 || index === 4 ? 15 : 25,
        1.5,
        delta,
      );
    }
    const p = story.current.progress;
    const reduced = story.current.reduced ?? false;
    const orbit = reduced ? 0 : Math.sin(p * Math.PI * 4) * 0.36;
    const cameraX = orbit + (index % 2 ? -0.16 : 0.16);
    const cameraZ = index === 6 ? 4.65 : index === 4 ? 5.55 : 5.85;
    if (reduced) {
      camera.position.set(0, 1.42, 5.85);
      camera.lookAt(0, 1.16, 0);
    } else {
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        cameraX,
        1.4,
        delta,
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        1.42 + Math.sin(p * Math.PI * 2) * 0.12,
        1.3,
        delta,
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        cameraZ,
        1.3,
        delta,
      );
      camera.lookAt(index % 2 ? -0.1 : 0.15, 1.16, 0);
    }
    last.current = index;
  });
  return null;
}

export function World({
  story,
  onReady,
}: {
  story: React.MutableRefObject<ScrollState>;
  onReady: () => void;
}) {
  return (
    <>
      <SceneColor story={story} />
      <MoodLighting story={story} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
        <circleGeometry args={[8, 64]} />
        <meshStandardMaterial color="#21151b" roughness={0.88} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.055, 0]}>
        <ringGeometry args={[1.2, 1.24, 64]} />
        <meshBasicMaterial color="#795036" transparent opacity={0.7} />
      </mesh>
      <FadeGroup story={story} visible={(i) => i <= 2 || i === 7}>
        <Pavilion />
      </FadeGroup>
      <FadeGroup story={story} visible={(i) => i <= 2 || i === 7}>
        <DistantLiyue />
      </FadeGroup>
      <FadeGroup story={story} visible={(i) => i === 3 || i === 4}>
        <WuwangTrees />
      </FadeGroup>
      <FadeGroup story={story} visible={(i) => i === 4}>
        <BoundaryPlatforms />
      </FadeGroup>
      <Lantern position={[-2.9, 1.35, -1.3]} scale={0.84} />
      <Lantern position={[2.7, 1.8, -2.25]} scale={1.1} />
      <Lantern position={[-3.8, 0.2, -4]} scale={0.65} />
      <ContactShade story={story} />
      <PyroHalo story={story} />
      <HuTaoRig story={story} onReady={onReady} />
      <GhostCompanion story={story} />
      <ButterflySwarm story={story} />
      <Embers story={story} />
      <fog attach="fog" args={["#201119", 7, 25]} />
    </>
  );
}
