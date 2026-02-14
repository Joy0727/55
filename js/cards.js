// 52张玻璃卡片系统
export class CardManager {
    constructor(scene, camera, cardsData) {
        this.scene = scene;
        this.camera = camera;
        this.cardsData = cardsData;
        this.cards = [];
        this.deck = [...cardsData]; // 未抽取的牌
        this.drawnCards = []; // 已抽取的牌
        this.history = []; // 抽取历史
        
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.hoveredCard = null;
        this.selectedCard = null;
        
        this.createCards();
    }

    createCards() {
        // 创建52张卡片，排列成圆形
        const radius = 8;
        const angleStep = (Math.PI * 2) / 52;
        
        this.cardsData.forEach((cardData, index) => {
            const angle = index * angleStep;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const y = (Math.random() - 0.5) * 2;

            const card = this.createCard(cardData, x, y, z, index);
            this.cards.push(card);
            this.scene.add(card.mesh);
        });
    }

    createCard(cardData, x, y, z, index) {
        // 创建圆角卡片 - 使用RoundedBoxGeometry或自定义形状
        const width = 1.2;
        const height = 1.8;
        const radius = 0.1;
        
        // 创建圆角矩形形状
        const shape = new THREE.Shape();
        shape.moveTo(-width/2 + radius, height/2);
        shape.lineTo(width/2 - radius, height/2);
        shape.quadraticCurveTo(width/2, height/2, width/2, height/2 - radius);
        shape.lineTo(width/2, -height/2 + radius);
        shape.quadraticCurveTo(width/2, -height/2, width/2 - radius, -height/2);
        shape.lineTo(-width/2 + radius, -height/2);
        shape.quadraticCurveTo(-width/2, -height/2, -width/2, -height/2 + radius);
        shape.lineTo(-width/2, height/2 - radius);
        shape.quadraticCurveTo(-width/2, height/2, -width/2 + radius, height/2);
        
        const geometry = new THREE.ShapeGeometry(shape);
        
        // 创建粉色纸张纹理
        const paperCanvas = document.createElement('canvas');
        paperCanvas.width = 512;
        paperCanvas.height = 512;
        const paperCtx = paperCanvas.getContext('2d');
        
        // 粉色纸张背景
        const gradient = paperCtx.createLinearGradient(0, 0, 512, 512);
        gradient.addColorStop(0, '#ffd6e8');
        gradient.addColorStop(0.5, '#ffc0d9');
        gradient.addColorStop(1, '#ffb3d1');
        paperCtx.fillStyle = gradient;
        paperCtx.fillRect(0, 0, 512, 512);
        
        // 添加纸张纹理
        paperCtx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        for (let i = 0; i < 1000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const size = Math.random() * 2;
            paperCtx.fillRect(x, y, size, size);
        }
        
        const paperTexture = new THREE.CanvasTexture(paperCanvas);
        paperTexture.repeat.set(1, 1);
        
        // 正面材质（粉色纸张）
        const frontMaterial = new THREE.MeshStandardMaterial({
            map: paperTexture,
            color: 0xffc0d9,
            transparent: true,
            opacity: 0.95,
            metalness: 0.1,
            roughness: 0.8,
            side: THREE.FrontSide
        });

        // 背面材质（也是粉色纸张）
        const backMaterial = new THREE.MeshStandardMaterial({
            map: paperTexture,
            color: 0xffc0d9,
            transparent: true,
            opacity: 0.95,
            metalness: 0.1,
            roughness: 0.8,
            side: THREE.BackSide
        });

        const mesh = new THREE.Mesh(geometry, [frontMaterial, backMaterial]);
        mesh.position.set(x, y, z);
        mesh.rotation.y = Math.atan2(z, x);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 添加柔和发光边框（使用Shape的轮廓）
        try {
            const edgeGeometry = new THREE.EdgesGeometry(geometry);
            const edgeMaterial = new THREE.LineBasicMaterial({
                color: 0xffb6c1,
                transparent: true,
                opacity: 0.6,
                linewidth: 2
            });
            const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
            mesh.add(edges);
        } catch (e) {
            // 如果EdgesGeometry不支持ShapeGeometry，则使用备用方案
            // 创建一个简单的边框线框
            const wireframe = new THREE.WireframeGeometry(geometry);
            const lineMaterial = new THREE.LineBasicMaterial({
                color: 0xffb6c1,
                transparent: true,
                opacity: 0.6
            });
            const wireframeLines = new THREE.LineSegments(wireframe, lineMaterial);
            mesh.add(wireframeLines);
        }

        // 添加柔和阴影
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 添加编号文字（右上角，粉色小数字）
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ff69b4';
        ctx.font = 'bold 60px Georgia';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(cardData.id, 120, 10);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ 
            map: texture,
            transparent: true,
            opacity: 0.9
        });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(0.3, 0.3, 1);
        sprite.position.set(0.5, 0.8, 0.01); // 右上角位置
        mesh.add(sprite);

        // 点光源（柔和粉色光）
        const light = new THREE.PointLight(0xffb6c1, 0.4, 3);
        light.position.set(0, 0, 0);
        mesh.add(light);

        return {
            mesh,
            light,
            cardData,
            index,
            isDrawn: false,
            isHovered: false,
            isSelected: false,
            basePosition: { x, y, z },
            baseRotation: Math.atan2(z, x)
        };
    }

    update(deltaTime, cameraPosition, inputMode) {
        const time = Date.now() * 0.001;

        // 更新每张卡片的浮动动画
        this.cards.forEach((card) => {
            if (card.isDrawn) {
                card.mesh.material[0].opacity = 0.3;
                card.light.intensity = 0.1;
                return;
            }

            // 轻微浮动
            const floatY = Math.sin(time * 0.5 + card.index * 0.1) * 0.1;
            card.mesh.position.y = card.basePosition.y + floatY;

            // 检查悬停（仅鼠标模式）
            if (inputMode === 'mouse') {
                this.checkHover(card);
            }
        });
    }

    checkHover(card) {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObject(card.mesh);

        if (intersects.length > 0) {
            if (this.hoveredCard !== card) {
                this.hoverCard(card);
            }
        } else {
            if (this.hoveredCard === card) {
                this.unhoverCard(card);
            }
        }
    }

    hoverCard(card) {
        if (this.hoveredCard && this.hoveredCard !== card) {
            this.unhoverCard(this.hoveredCard);
        }

        this.hoveredCard = card;
        card.isHovered = true;

        if (typeof gsap !== 'undefined') {
            gsap.to(card.mesh.scale, {
                x: 1.2,
                y: 1.2,
                z: 1.2,
                duration: 0.3
            });
            gsap.to(card.light, {
                intensity: 0.8,
                duration: 0.3
            });
        } else {
            card.mesh.scale.set(1.2, 1.2, 1.2);
            card.light.intensity = 0.8;
        }
    }

    unhoverCard(card) {
        if (!card.isHovered) return;

        card.isHovered = false;
        if (typeof gsap !== 'undefined') {
            gsap.to(card.mesh.scale, {
                x: 1,
                y: 1,
                z: 1,
                duration: 0.3
            });
            gsap.to(card.light, {
                intensity: 0.3,
                duration: 0.3
            });
        } else {
            card.mesh.scale.set(1, 1, 1);
            card.light.intensity = 0.3;
        }
    }

    // 按顺序抽取一张卡片（1-52）
    drawNextCard() {
        if (this.deck.length === 0) return null;

        // 按顺序抽取第一张（id最小的）
        const sortedDeck = [...this.deck].sort((a, b) => a.id - b.id);
        const cardData = sortedDeck[0];
        
        // 从牌堆中移除
        const index = this.deck.findIndex(c => c.id === cardData.id);
        if (index !== -1) {
            this.deck.splice(index, 1);
        }
        
        // 找到对应的3D卡片对象
        const card = this.cards.find(c => c.cardData.id === cardData.id);
        if (!card) return null;

        // 不使用正反，统一显示正面
        const isReversed = false;
        
        return {
            card,
            cardData,
            isReversed
        };
    }

    // 将卡片拉向相机
    pullCardToCamera(card, isReversed) {
        card.isSelected = true;
        card.isDrawn = true;
        this.selectedCard = card;

        // 移动到相机前方
        const targetZ = this.camera.position.z - 3;
        
        if (typeof gsap !== 'undefined') {
            gsap.to(card.mesh.position, {
                x: 0,
                y: 0,
                z: targetZ,
                duration: 1,
                ease: "power2.out"
            });

            // 旋转卡片
            if (isReversed) {
                gsap.to(card.mesh.rotation, {
                    y: card.baseRotation + Math.PI,
                    duration: 1
                });
            } else {
                gsap.to(card.mesh.rotation, {
                    y: 0,
                    duration: 1
                });
            }
        } else {
            card.mesh.position.set(0, 0, targetZ);
            if (isReversed) {
                card.mesh.rotation.y = card.baseRotation + Math.PI;
            } else {
                card.mesh.rotation.y = 0;
            }
        }

        return card;
    }

    // 确认抽取，卡片溶解成粒子
    confirmDraw(drawResult) {
        const { card, cardData, isReversed } = drawResult;
        
        // 添加到历史
        this.history.push({
            id: cardData.id,
            title: cardData.title,
            orientation: isReversed ? 'reversed' : 'upright',
            category: cardData.category,
            text: isReversed ? cardData.reversedText : cardData.uprightText
        });

        // 触发粒子溶解效果
        this.dissolveCard(card);

        // 隐藏卡片
        card.mesh.visible = false;
        this.selectedCard = null;

        return drawResult;
    }

    dissolveCard(card) {
        // 创建粒子系统
        const particleCount = 100;
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);

        const cardPos = card.mesh.position;

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            positions[i3] = cardPos.x;
            positions[i3 + 1] = cardPos.y;
            positions[i3 + 2] = cardPos.z;

            colors[i3] = 1; // R
            colors[i3 + 1] = 0.7; // G
            colors[i3 + 2] = 0.8; // B

            sizes[i] = Math.random() * 0.1 + 0.05;
        }

        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particles.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        particles.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const particleMaterial = new THREE.PointsMaterial({
            size: 0.1,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true
        });

        const particleSystem = new THREE.Points(particles, particleMaterial);
        this.scene.add(particleSystem);

        // 动画粒子
        const velocities = [];
        for (let i = 0; i < particleCount; i++) {
            velocities.push({
                x: (Math.random() - 0.5) * 0.3,
                y: Math.random() * 0.2 + 0.1,
                z: (Math.random() - 0.5) * 0.3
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

                velocities[i].y += 0.01; // 向上飘
            }

            particleSystem.geometry.attributes.position.needsUpdate = true;
            particleMaterial.opacity = Math.max(0, 1 - frame / 120);

            if (frame < 120) {
                requestAnimationFrame(animateParticles);
            } else {
                this.scene.remove(particleSystem);
            }
        };

        animateParticles();
    }

    getAllCards() {
        return this.cards;
    }

    getDeckSize() {
        return this.deck.length;
    }

    getHistory() {
        return this.history;
    }

    setMousePosition(x, y) {
        this.mouse.x = x;
        this.mouse.y = y;
    }
}