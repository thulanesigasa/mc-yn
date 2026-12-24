import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';

let scene, camera, renderer, composer, controls;
const clock = new THREE.Clock();

export function initScene() {
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = Math.max(30, 44 / camera.aspect);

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
    camera.position.z = Math.max(30, 44 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}

export { scene, camera, renderer, composer, controls, clock };
