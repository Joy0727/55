// 主应用入口
import { SceneManager } from './scene.js';
import { CardManager } from './cards.js';
import { GestureDetector } from './gestures.js';
import { AudioManager } from './audio.js';
import { UIManager } from './ui.js';
import { HeartFormation } from './heart.js';
import { startFireworkShow } from './firework.js';

class HeartReasonsApp {
    constructor() {
        this.sceneManager = null;
        this.cardManager = null;
        this.gestureDetector = null;
        this.audioManager = null;
        this.uiManager = null;
        this.heartFormation = null;
        
        this.inputMode = 'mouse'; // 'mouse' or 'gesture'
        this.currentDraw = null;
        this.drawCount = 0;
        this.isDrawing = false;
        this.lastTime = 0;

        this.init();
    }

    async init() {
        // 加载卡片数据
        const cardsData = await this.loadCardsData();
        
        // 初始化各个管理器
        const container = document.getElementById('canvas-container');
        this.sceneManager = new SceneManager(container);
        this.cardManager = new CardManager(
            this.sceneManager.getScene(),
            this.sceneManager.getCamera(),
            cardsData
        );
        this.uiManager = new UIManager();
        this.heartFormation = new HeartFormation(this.sceneManager.getScene());
        this.audioManager = new AudioManager();

        // 尝试初始化手势检测
        this.gestureDetector = new GestureDetector();
        const gestureSuccess = await this.gestureDetector.initialize();
        
        if (gestureSuccess) {
            this.inputMode = 'gesture';
            this.setupGestureMode();
        } else {
            this.inputMode = 'mouse';
            this.setupMouseMode();
        }

        this.uiManager.setMode(this.inputMode);

        // 设置事件监听
        this.setupEventListeners();

        // 背景音乐：July - In Love 循环
        this.audioManager.startAmbient();

        // 开始渲染循环
        this.animate();
    }

    async loadCardsData() {
        try {
            const response = await fetch('data/cards.json');
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Failed to load cards data:', error);
            return [];
        }
    }

    setupGestureMode() {
        this.gestureDetector.onGesture('open', () => {
            if (!this.isDrawing && this.cardManager.getDeckSize() > 0) {
                // 准备抽取
                this.uiManager.showHint("Choose gently.", 2000);
            }
        });

        this.gestureDetector.onGesture('pinch', () => {
            if (!this.isDrawing && this.cardManager.getDeckSize() > 0) {
                this.drawCard();
            }
        });

        this.gestureDetector.onGesture('fist', () => {
            if (this.currentDraw) {
                this.confirmDraw();
            }
        });
    }

    setupMouseMode() {
        // 鼠标点击抽取
        document.addEventListener('click', (e) => {
            if (this.isDrawing || this.cardManager.getDeckSize() === 0) return;
            
            const mouse = new THREE.Vector2();
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            
            this.cardManager.setMousePosition(mouse.x, mouse.y);
            
            // 双击确认
            if (e.detail === 2) {
                if (this.currentDraw) {
                    this.confirmDraw();
                }
            } else {
                // 单击抽取
                this.drawCard();
            }
        });

        // 鼠标移动更新
        document.addEventListener('mousemove', (e) => {
            const mouse = new THREE.Vector2();
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            this.cardManager.setMousePosition(mouse.x, mouse.y);
        });
    }

    setupEventListeners() {
        // 确认抽取
        document.addEventListener('confirmDraw', () => {
            this.confirmDraw();
        });

        // 模式切换
        document.getElementById('mode-toggle').addEventListener('click', () => {
            if (this.inputMode === 'mouse' && this.gestureDetector.isInitialized) {
                this.inputMode = 'gesture';
                this.setupGestureMode();
            } else {
                this.inputMode = 'mouse';
                this.setupMouseMode();
            }
            this.uiManager.setMode(this.inputMode);
        });
    }

    drawCard() {
        if (this.isDrawing || this.cardManager.getDeckSize() === 0) return;

        this.isDrawing = true;
        const drawResult = this.cardManager.drawNextCard();
        
        if (!drawResult) return;

        this.currentDraw = drawResult;
        this.drawCount++;

        // 拉取卡片
        this.cardManager.pullCardToCamera(drawResult.card, drawResult.isReversed);

        // 显示卡片内容
        setTimeout(() => {
            this.uiManager.showCardReveal(drawResult.cardData, drawResult.isReversed);
            this.sceneManager.addCameraShake(0.02);
        }, 1000);

        // 更新进度
        this.uiManager.updateProgress(this.drawCount, 52);

        // 更新提示
        if (this.drawCount < 21) {
            this.uiManager.showHint("继续探索...", 2000);
        } else if (this.drawCount > 40) {
            this.uiManager.showHint("你一直都知道...", 2000);
        }
    }

    confirmDraw() {
        if (!this.currentDraw) return;

        const drawResult = this.currentDraw;
        const currentCardId = drawResult.cardData.id;
        
        // 确认抽取
        this.cardManager.confirmDraw(drawResult);

        // 隐藏卡片揭示面板
        this.uiManager.hideCardReveal();

        this.currentDraw = null;
        this.isDrawing = false;

        // 检查是否是第21张卡后的过渡
        if (currentCardId === 21) {
            setTimeout(() => {
                this.uiManager.showTransition();
                this.sceneManager.transitionToPhase2();
                if (this.audioManager && this.audioManager.transitionToPhase2) {
                    this.audioManager.transitionToPhase2();
                }
            }, 500);
        }

        // 抽完 52 张后播放结尾烟花秀，最后打出「新年快乐」
        if (this.cardManager.getDeckSize() === 0) {
            setTimeout(() => {
                startFireworkShow();
            }, 1500);
        }
        }

    animate() {
        requestAnimationFrame(() => this.animate());

        const currentTime = Date.now();
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // 更新相机
        const cameraPos = this.sceneManager.getCamera().position;
        this.sceneManager.updateCamera(deltaTime);

        // 更新卡片
        if (this.cardManager) {
            this.cardManager.update(deltaTime, cameraPos, this.inputMode);
        }

        // 旋转星星
        if (this.sceneManager.stars) {
            this.sceneManager.stars.rotation.y += 0.0001;
        }

        // 渲染
        this.sceneManager.render();
    }
}

// 启动主应用（52 张牌体验）
function startMainApp() {
    if (typeof THREE === 'undefined') {
        console.error('THREE.js not loaded');
        setTimeout(startMainApp, 100);
        return;
    }
    new HeartReasonsApp();
}

// 情人节信封引导页：点击打开 → 显示信 → 点击继续进入主应用
function setupEnvelopeIntro() {
    const intro = document.getElementById('envelope-intro');
    const wrap = document.getElementById('envelope-wrap');
    const seal = document.getElementById('envelope-seal');
    const letterStage = document.getElementById('letter-stage');
    const letterPaper = document.getElementById('letter-paper');
    const btnContinue = document.getElementById('letter-continue');

    if (!intro || !seal || !letterStage || !letterPaper || !btnContinue) return;

    let opened = false;

    seal.addEventListener('click', () => {
        if (opened) return;
        opened = true;
        intro.classList.add('letter-open');
        wrap.classList.add('opening');
        if (typeof gsap !== 'undefined') {
            gsap.to(letterStage, { opacity: 1, duration: 0.2 });
        }
        letterStage.classList.add('visible');
        setTimeout(() => {
            letterPaper.classList.add('visible');
        }, 400);
    });

    btnContinue.addEventListener('click', () => {
        intro.classList.add('hidden');
        setTimeout(() => {
            startMainApp();
        }, 400);
    });
}

function initApp() {
    const intro = document.getElementById('envelope-intro');
    if (intro) {
        setupEnvelopeIntro();
        return;
    }
    startMainApp();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}