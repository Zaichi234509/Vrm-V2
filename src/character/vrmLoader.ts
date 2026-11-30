import { useGLTF } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import { VRMLoaderPlugin } from "@pixiv/three-vrm";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";

export const vrmUrl = "/5106481623181177642.vrm";
export const weaponUrl = "/staff_of_homa_-_genshin_impact.glb";

export class VRMGLTFLoader extends GLTFLoader {
  constructor(manager?: THREE.LoadingManager) {
    super(manager);
    this.register((parser) => new VRMLoaderPlugin(parser));
  }
}

export function preloadCharacterAssets() {
  useLoader.preload(VRMGLTFLoader, vrmUrl);
  useGLTF.preload(weaponUrl);
}
