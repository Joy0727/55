// Three.js场景设置
export class SceneManager {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: true 
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 1);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        container.appendChild(this.renderer.domElement);

        // 相机初始位置
        this.camera.position.set(0, 0, 10);
        this.targetPosition = new THREE.Vector3(0, 0, 10);
        this.cameraShake = { x: 0, y: 0, z: 0 };

        // 鼠标位置用于视差
        this.mouse = new THREE.Vector2();
        this.setupMouseTracking();

        // 环境设置
        this.setupLighting();
        this.setupFog();
        this.setupStars();

        // 窗口调整
        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupLighting() {
        // 环境光
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambientLight);

        // 主光源 - 会根据阶段变化
        this.mainLight = new THREE.DirectionalLight(0xffb6c1, 0.8);
        this.mainLight.position.set(5, 5, 5);
        this.mainLight.castShadow = true;
        this.scene.add(this.mainLight);

        // 点光源用于卡片发光
        this.cardLights = [];
    }

    setupFog() {
        this.scene.fog = new THREE.FogExp2(0x000000, 0.05);
    }

    setupStars() {
        const starsGeometry = new THREE.BufferGeometry();
        const starsMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.1,
            transparent: true,
            opacity: 0.8
        });

        const starsVertices = [];
        for (let i = 0; i < 10000; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starsVertices.push(x, y, z);
        }

        starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));
        const stars = new THREE.Points(starsGeometry, starsMaterial);
        this.scene.add(stars);
        this.stars = stars;
    }

    setupMouseTracking() {
        document.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });
    }

    updateCamera(deltaTime) {
        // 鼠标视差效果
        const parallaxStrength = 0.2;
        const targetX = this.mouse.x * parallaxStrength;
        const targetY = this.mouse.y * parallaxStrength;
        this.camera.position.x += (targetX - this.camera.position.x) * 0.05;
        this.camera.position.y += (targetY - this.camera.position.y) * 0.05;

        // 平滑移动到目标位置
        this.camera.position.lerp(this.targetPosition, 0.05);

        // 相机抖动（心跳效果）
        if (this.cameraShake.x !== 0 || this.cameraShake.y !== 0 || this.cameraShake.z !== 0) {
            this.camera.position.x += this.cameraShake.x;
            this.camera.position.y += this.cameraShake.y;
            this.camera.position.z += this.cameraShake.z;
            
            // 衰减抖动
            this.cameraShake.x *= 0.9;
            this.cameraShake.y *= 0.9;
            this.cameraShake.z *= 0.9;
        }

        this.camera.lookAt(0, 0, 0);
    }

    addCameraShake(intensity = 0.02) {
        this.cameraShake.x = (Math.random() - 0.5) * intensity;
        this.cameraShake.y = (Math.random() - 0.5) * intensity;
        this.cameraShake.z = (Math.random() - 0.5) * intensity;
    }

    setCameraPosition(x, y, z) {
        this.targetPosition.set(x, y, z);
    }

    // 切换到阶段2（更温暖的光照，但背景保持暗色，亮度降低）
    transitionToPhase2() {
        // 不改变背景颜色，保持黑色，但降低亮度
        const targetColor = { r: 0.9, g: 0.7, b: 0.8 };
        
        if (typeof gsap !== 'undefined') {
            // 只改变光照颜色，不改变背景
            gsap.to(this.mainLight.color, {
                r: targetColor.r,
                g: targetColor.g,
                b: targetColor.b,
                duration: 2
            });
            // 降低光照强度，让背景更暗
            gsap.to(this.mainLight, {
                intensity: 0.5,
                duration: 2
            });
            
            // 降低环境光
            const ambientLight = this.scene.children.find(child => child.type === 'AmbientLight');
            if (ambientLight) {
                gsap.to(ambientLight, {
                    intensity: 0.15,
                    duration: 2
                });
            }
        } else {
            this.mainLight.color.setRGB(targetColor.r, targetColor.g, targetColor.b);
            this.mainLight.intensity = 0.5;
            const ambientLight = this.scene.children.find(child => child.type === 'AmbientLight');
            if (ambientLight) {
                ambientLight.intensity = 0.15;
            }
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    getScene() {
        return this.scene;
    }

    getCamera() {
        return this.camera;
    }

    getRenderer() {
        return this.renderer;
    }
}