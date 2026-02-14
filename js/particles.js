// 粒子系统 - 用于最终场景
export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
    }

    // 收集所有历史卡片的粒子位置
    collectParticlePositions(history) {
        const positions = [];
        history.forEach((item, index) => {
            const angle = (index / history.length) * Math.PI * 2;
            const radius = 5;
            positions.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius,
                z: -10 + (index / history.length) * 5
            });
        });
        return positions;
    }

    // 创建粒子汇聚效果
    createConvergenceEffect(startPositions, targetPosition) {
        const particleCount = startPositions.length * 10;
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);

        let index = 0;
        startPositions.forEach((startPos) => {
            for (let i = 0; i < 10; i++) {
                const i3 = index * 3;
                positions[i3] = startPos.x + (Math.random() - 0.5) * 0.5;
                positions[i3 + 1] = startPos.y + (Math.random() - 0.5) * 0.5;
                positions[i3 + 2] = startPos.z + (Math.random() - 0.5) * 0.5;

                colors[i3] = 1;
                colors[i3 + 1] = 0.7;
                colors[i3 + 2] = 0.8;

                sizes[index] = Math.random() * 0.1 + 0.05;
                index++;
            }
        });

        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particles.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        particles.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

        const material = new THREE.PointsMaterial({
            size: 0.1,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particleSystem = new THREE.Points(particles, material);
        this.scene.add(particleSystem);

        // 动画粒子汇聚
        const animate = () => {
            const positions = particleSystem.geometry.attributes.position.array;
            let allConverged = true;

            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                const dx = targetPosition.x - positions[i3];
                const dy = targetPosition.y - positions[i3 + 1];
                const dz = targetPosition.z - positions[i3 + 2];
                const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

                if (distance > 0.1) {
                    allConverged = false;
                    positions[i3] += dx * 0.05;
                    positions[i3 + 1] += dy * 0.05;
                    positions[i3 + 2] += dz * 0.05;
                }
            }

            particleSystem.geometry.attributes.position.needsUpdate = true;

            if (!allConverged) {
                requestAnimationFrame(animate);
            } else {
                // 粒子汇聚完成，可以形成心脏
                const event = new CustomEvent('particlesConverged');
                document.dispatchEvent(event);
            }
        };

        animate();
    }
}