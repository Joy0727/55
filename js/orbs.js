// 52个发光球体系统
// THREE 从全局对象获取（通过script标签加载）

export class OrbManager {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.orbs = [];
        this.activeOrbIndex = 0;
        this.activatedOrbs = new Set();
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.hoveredOrb = null;

        this.setupMouseTracking();
    }

    createOrbs(count = 52) {
        // 创建螺旋路径
        const radius = 2;
        const heightStep = 0.3;
        const angleStep = (Math.PI * 2) / count * 0.5;

        for (let i = 0; i < count; i++) {
            const angle = i * angleStep;
            const height = i * heightStep - (count * heightStep) / 2;
            const x = Math.cos(angle) * radius * (1 + i * 0.05);
            const z = -i * 0.5 - 5;
            const y = height + Math.sin(i * 0.2) * 0.5;

            const orb = this.createOrb(x, y, z, i);
            this.orbs.push(orb);
            this.scene.add(orb.mesh);
        }
    }

    createOrb(x, y, z, index) {
        const geometry = new THREE.SphereGeometry(0.15, 32, 32);
        const material = new THREE.MeshStandardMaterial({
            color: 0xffb6c1,
            emissive: 0xffb6c1,
            emissiveIntensity: 0.5,
            metalness: 0.3,
            roughness: 0.2
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 添加发光效果
        const glowGeometry = new THREE.SphereGeometry(0.2, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xffb6c1,
            transparent: true,
            opacity: 0.3
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        mesh.add(glow);

        // 点光源
        const light = new THREE.PointLight(0xffb6c1, 0.5, 2);
        light.position.set(0, 0, 0);
        mesh.add(light);

        // 随机浮动动画
        const floatOffset = {
            x: (Math.random() - 0.5) * 0.1,
            y: (Math.random() - 0.5) * 0.1,
            z: (Math.random() - 0.5) * 0.1
        };

        const basePosition = { x, y, z };
        const timeOffset = Math.random() * Math.PI * 2;

        return {
            mesh,
            light,
            index,
            basePosition,
            floatOffset,
            timeOffset,
            isActivated: false,
            isPulsing: false
        };
    }

    setupMouseTracking() {
        document.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        document.addEventListener('click', (e) => {
            this.handleClick(e);
        });
    }

    update(deltaTime, cameraPosition) {
        const time = Date.now() * 0.001;

        // 更新每个球体的浮动动画
        this.orbs.forEach((orb, index) => {
            if (orb.isActivated) {
                orb.mesh.material.emissiveIntensity = 0.3;
                orb.light.intensity = 0.3;
                return;
            }

            // 随机浮动
            const floatX = Math.sin(time * 0.5 + orb.timeOffset) * orb.floatOffset.x;
            const floatY = Math.cos(time * 0.7 + orb.timeOffset) * orb.floatOffset.y;
            const floatZ = Math.sin(time * 0.6 + orb.timeOffset) * orb.floatOffset.z;

            orb.mesh.position.x = orb.basePosition.x + floatX;
            orb.mesh.position.y = orb.basePosition.y + floatY;
            orb.mesh.position.z = orb.basePosition.z + floatZ;

            // 检查是否是最接近的未激活球体
            const distance = orb.mesh.position.distanceTo(cameraPosition);
            const isClosest = index === this.getClosestOrbIndex(cameraPosition);

            if (isClosest && !orb.isActivated) {
                this.checkHover(orb);
            }
        });

        // 鼠标快速移动时的星星拖尾效果
        this.handleStarStreak();
    }

    getClosestOrbIndex(cameraPosition) {
        let closestIndex = -1;
        let minDistance = Infinity;

        this.orbs.forEach((orb, index) => {
            if (orb.isActivated) return;
            const distance = orb.mesh.position.distanceTo(cameraPosition);
            if (distance < minDistance) {
                minDistance = distance;
                closestIndex = index;
            }
        });

        return closestIndex;
    }

    checkHover(orb) {
        // 简化悬停检测：直接检查距离
        const cameraPos = this.camera.position;
        const orbPos = orb.mesh.position;
        const distance = cameraPos.distanceTo(orbPos);
        
        // 如果距离很近（可交互范围），则悬停
        if (distance < 2) {
            if (this.hoveredOrb !== orb) {
                this.hoverOrb(orb);
            }
        } else {
            if (this.hoveredOrb === orb) {
                this.unhoverOrb(orb);
            }
        }
    }

    hoverOrb(orb) {
        if (this.hoveredOrb && this.hoveredOrb !== orb) {
            this.unhoverOrb(this.hoveredOrb);
        }

        this.hoveredOrb = orb;
        orb.isPulsing = true;

        // 脉冲动画
        if (typeof gsap !== 'undefined') {
            gsap.to(orb.mesh.scale, {
                x: 1.5,
                y: 1.5,
                z: 1.5,
                duration: 0.5,
                yoyo: true,
                repeat: -1,
                ease: "power2.inOut"
            });

            gsap.to(orb.mesh.material, {
                emissiveIntensity: 1.5,
                duration: 0.5,
                yoyo: true,
                repeat: -1,
                ease: "power2.inOut"
            });
        }

        orb.mesh.material.color.setHex(0xff69b4);
    }

    unhoverOrb(orb) {
        if (!orb.isPulsing) return;

        orb.isPulsing = false;
        if (typeof gsap !== 'undefined') {
            gsap.killTweensOf(orb.mesh.scale);
            gsap.killTweensOf(orb.mesh.material);

            gsap.to(orb.mesh.scale, {
                x: 1,
                y: 1,
                z: 1,
                duration: 0.3
            });

            gsap.to(orb.mesh.material, {
                emissiveIntensity: 0.5,
                duration: 0.3
            });
        }

        orb.mesh.material.color.setHex(0xffb6c1);
    }

    handleClick(event) {
        // 使用raycaster检测点击
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // 检查所有未激活的球体
        const unactivatedOrbs = this.orbs.filter(orb => !orb.isActivated);
        const orbMeshes = unactivatedOrbs.map(orb => orb.mesh);
        
        const intersects = this.raycaster.intersectObjects(orbMeshes);
        
        if (intersects.length > 0) {
            const clickedMesh = intersects[0].object;
            const clickedOrb = this.orbs.find(orb => orb.mesh === clickedMesh);
            
            if (clickedOrb && !clickedOrb.isActivated) {
                this.activateOrb(clickedOrb);
            }
        }
    }

    activateOrb(orb) {
        if (orb.isActivated) return;

        orb.isActivated = true;
        this.activatedOrbs.add(orb.index);
        this.unhoverOrb(orb);

        // 爆炸效果
        this.explodeOrb(orb);

        // 触发激活事件
        const event = new CustomEvent('orbActivated', { detail: { index: orb.index } });
        document.dispatchEvent(event);
    }

    explodeOrb(orb) {
        // 创建粒子系统
        const particleCount = 50;
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            positions[i3] = orb.mesh.position.x;
            positions[i3 + 1] = orb.mesh.position.y;
            positions[i3 + 2] = orb.mesh.position.z;

            colors[i3] = 1; // R
            colors[i3 + 1] = 0.7; // G
            colors[i3 + 2] = 0.8; // B
        }

        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particles.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const particleMaterial = new THREE.PointsMaterial({
            size: 0.1,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particleSystem = new THREE.Points(particles, particleMaterial);
        this.scene.add(particleSystem);

        // 动画粒子
        const velocities = [];
        for (let i = 0; i < particleCount; i++) {
            velocities.push({
                x: (Math.random() - 0.5) * 0.2,
                y: (Math.random() - 0.5) * 0.2,
                z: (Math.random() - 0.5) * 0.2
            });
        }

        let frame = 0;
        const animateParticles = () => {
            frame++;
            const positions = particleSystem.geometry.attributes.position.array;

            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                positions[i3] += velocities[i].x;
                positions[i3 + 1] += velocities[i].y;
                positions[i3 + 2] += velocities[i].z;

                velocities[i].y -= 0.01; // 重力
            }

            particleSystem.geometry.attributes.position.needsUpdate = true;
            particleSystem.material.opacity = Math.max(0, 1 - frame / 60);

            if (frame < 60) {
                requestAnimationFrame(animateParticles);
            } else {
                this.scene.remove(particleSystem);
            }
        };

        animateParticles();

        // 隐藏原始球体
        if (typeof gsap !== 'undefined') {
            gsap.to(orb.mesh.material, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    orb.mesh.visible = false;
                }
            });
        } else {
            orb.mesh.visible = false;
        }
    }

    handleStarStreak() {
        // 检测快速鼠标移动
        if (this.lastMouseX === undefined) {
            this.lastMouseX = this.mouse.x;
            this.lastMouseY = this.mouse.y;
            return;
        }

        const speed = Math.sqrt(
            Math.pow(this.mouse.x - this.lastMouseX, 2) +
            Math.pow(this.mouse.y - this.lastMouseY, 2)
        );

        if (speed > 0.1) {
            // 创建拖尾效果（可以通过后处理或粒子系统实现更复杂的效果）
            // 这里简化处理，可以通过调整渲染效果来实现
        }

        this.lastMouseX = this.mouse.x;
        this.lastMouseY = this.mouse.y;
    }

    getAllOrbs() {
        return this.orbs;
    }

    getActivatedCount() {
        return this.activatedOrbs.size;
    }

    lightUpAllActivated() {
        this.orbs.forEach(orb => {
            if (orb.isActivated) {
                orb.mesh.visible = true;
                if (typeof gsap !== 'undefined') {
                    gsap.to(orb.mesh.material, {
                        opacity: 1,
                        emissiveIntensity: 2,
                        duration: 1
                    });
                    gsap.to(orb.light, {
                        intensity: 1,
                        duration: 1
                    });
                } else {
                    orb.mesh.material.opacity = 1;
                    orb.mesh.material.emissiveIntensity = 2;
                    orb.light.intensity = 1;
                }
            }
        });
    }
}