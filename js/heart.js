// 3D心脏形成效果
export class HeartFormation {
    constructor(scene) {
        this.scene = scene;
        this.heart = null;
    }

    createHeart() {
        // 使用参数化方程创建心形
        const heartShape = new THREE.Shape();
        const points = [];

        for (let i = 0; i <= 50; i++) {
            const t = (i / 50) * Math.PI * 2;
            const x = 16 * Math.pow(Math.sin(t), 3);
            const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
            points.push(new THREE.Vector2(x * 0.05, y * 0.05));
        }

        heartShape.setFromPoints(points);

        const extrudeSettings = {
            depth: 0.3,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.05,
            bevelSegments: 8
        };

        const geometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
        const material = new THREE.MeshStandardMaterial({
            color: 0xff1493,
            emissive: 0xff1493,
            emissiveIntensity: 1,
            metalness: 0.3,
            roughness: 0.2
        });

        this.heart = new THREE.Mesh(geometry, material);
        this.heart.position.set(0, 0, -10);
        this.heart.scale.set(0, 0, 0);
        this.scene.add(this.heart);

        // 添加发光效果
        const glowGeometry = geometry.clone();
        glowGeometry.scale(1.1, 1.1, 1.1);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xff1493,
            transparent: true,
            opacity: 0.3
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.heart.add(glow);

        // 点光源
        const light = new THREE.PointLight(0xff1493, 2, 10);
        light.position.set(0, 0, 0);
        this.heart.add(light);

        return this.heart;
    }

    formFromParticles() {
        this.createHeart();
        this.animateHeartFormation();
    }

    animateHeartFormation() {
        if (typeof gsap === 'undefined') {
            this.heart.scale.set(1, 1, 1);
            return;
        }

        // 心脏形成动画
        gsap.to(this.heart.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: 2,
            ease: "elastic.out(1, 0.5)"
        });

        // 持续心跳动画
        gsap.to(this.heart.scale, {
            x: 1.1,
            y: 1.1,
            z: 1.1,
            duration: 0.6,
            delay: 2,
            yoyo: true,
            repeat: -1,
            ease: "power2.inOut"
        });

        // 旋转动画
        gsap.to(this.heart.rotation, {
            y: Math.PI * 2,
            duration: 20,
            repeat: -1,
            ease: "none"
        });
    }

    getHeart() {
        return this.heart;
    }
}