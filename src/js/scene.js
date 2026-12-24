import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { baseCameraDistance, minimumCameraDistance } from './framing.js';

let scene, camera, renderer, composer, controls;
const clock = new THREE.Clock();
const origin = new THREE.Vector3();
const orientation = new THREE.Quaternion();
const viewCorners = Array.from({length:8},()=>new THREE.Vector3());

export function initScene() {
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = baseCameraDistance(camera.aspect);
    camera.lookAt(origin);

    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.setClearColor(0xffffff, 1);
    scene.background = new THREE.Color(0xffffff);
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // Post Processing
    const renderScene = new RenderPass(scene, camera);

    composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    // White canvas: no additive bloom over white, keeping the original shader and orbit motion.

    // OrbitControls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(origin);
    controls.enablePan = false;
    // Hand expansion is still the zoom gesture. Disabling wheel/pinch zoom
    // prevents a user from accidentally cropping a centered base word.
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    window.addEventListener('resize', onWindowResize);

    return { scene, camera, renderer, composer, controls, clock };
}

function onWindowResize() {
    if (!camera || !renderer || !composer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.position.normalize().multiplyScalar(baseCameraDistance(camera.aspect));
    camera.lookAt(origin);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}

// The view is always looking at the word's exact origin. With a rotated
// mesh, a bounding-box corner may need a little extra room; fit the base
// text only, allowing its intentional hand/fist expansion to radiate freely.
export function fitCenteredWord(mesh){
    if(!camera||!controls||!mesh?.geometry.boundingBox)return;
    controls.target.copy(origin);
    camera.lookAt(origin);
    orientation.copy(camera.quaternion).invert().multiply(mesh.quaternion);
    const {min,max}=mesh.geometry.boundingBox;
    let i=0;
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
        viewCorners[i++].set(x,y,z).applyQuaternion(orientation);
    }
    const distance=minimumCameraDistance(viewCorners,camera.aspect,camera.fov);
    if(Math.abs(camera.position.length()-distance)>1e-5)
        camera.position.normalize().multiplyScalar(distance);
    camera.lookAt(origin);
}

export function recenterCamera(){
    if(!camera||!controls)return;
    const damping=controls.enableDamping,auto=controls.autoRotate;
    controls.enableDamping=false;controls.autoRotate=false;
    controls.reset();
    controls.target.copy(origin);
    camera.position.set(0,0,baseCameraDistance(camera.aspect));
    camera.lookAt(origin);
    controls.update(); // discard pending orbit deltas from before recenter
    controls.enableDamping=damping;controls.autoRotate=auto;
}

export { scene, camera, renderer, composer, controls, clock };
