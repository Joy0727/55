// UI管理系统
export class UIManager {
    constructor() {
        this.setupElements();
        this.currentHint = '';
        this.hintTimeout = null;
    }

    setupElements() {
        this.modeToggle = document.getElementById('mode-toggle');
        this.hintText = document.getElementById('hint-text');
        this.progressIndicator = document.getElementById('progress-indicator');
        this.cardReveal = document.getElementById('card-reveal');
        this.cardNumber = document.getElementById('card-number');
        this.cardOrientation = document.getElementById('card-orientation');
        this.cardTitle = document.getElementById('card-title');
        this.cardText = document.getElementById('card-text');
        this.confirmButton = document.getElementById('confirm-button');
        this.transitionText = document.getElementById('transition-text');
        this.finalText = document.getElementById('final-text');

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.confirmButton.addEventListener('click', () => {
            const event = new CustomEvent('confirmDraw');
            document.dispatchEvent(event);
        });
    }

    setMode(mode) {
        this.modeToggle.textContent = mode === 'gesture' ? 'Gesture Mode' : 'Mouse Mode';
    }

    showHint(text, duration = 3000) {
        this.currentHint = text;
        this.hintText.textContent = text;
        
        if (typeof gsap !== 'undefined') {
            gsap.to(this.hintText, {
                opacity: 1,
                duration: 0.5
            });
        } else {
            this.hintText.style.opacity = '1';
        }

        if (this.hintTimeout) {
            clearTimeout(this.hintTimeout);
        }

        this.hintTimeout = setTimeout(() => {
            this.hideHint();
        }, duration);
    }

    hideHint() {
        if (typeof gsap !== 'undefined') {
            gsap.to(this.hintText, {
                opacity: 0,
                duration: 0.5
            });
        } else {
            this.hintText.style.opacity = '0';
        }
    }

    updateProgress(current, total) {
        this.progressIndicator.textContent = `${current} / ${total}`;
        
        if (current === 0) {
            if (typeof gsap !== 'undefined') {
                gsap.to(this.progressIndicator, {
                    opacity: 0,
                    duration: 0.5
                });
            } else {
                this.progressIndicator.style.opacity = '0';
            }
        } else {
            if (typeof gsap !== 'undefined') {
                gsap.to(this.progressIndicator, {
                    opacity: 1,
                    duration: 0.5
                });
            } else {
                this.progressIndicator.style.opacity = '1';
            }
        }
    }

    showCardReveal(cardData, isReversed) {
        this.cardReveal.style.pointerEvents = 'auto';
        this.confirmButton.style.pointerEvents = 'auto';
        
        this.cardNumber.textContent = cardData.id;
        
        // 根据卡片ID显示类别
        if (cardData.id <= 21) {
            this.cardTitle.textContent = '💓';
            // 移除暗色模式
            this.cardReveal.classList.remove('dark-mode');
        } else {
            this.cardTitle.textContent = '✨';
            // 添加暗色模式（更暗的背景）
            this.cardReveal.classList.add('dark-mode');
        }
        
        // 隐藏orientation，统一显示正面
        this.cardOrientation.style.opacity = '0';
        this.cardText.textContent = cardData.uprightText;

        // 打字效果
        const fullText = cardData.uprightText;
        this.cardText.textContent = '';
        
        if (typeof gsap !== 'undefined') {
            gsap.to(this.cardReveal, {
                opacity: 1,
                scale: 1,
                duration: 0.5,
                ease: "back.out(1.7)"
            });
        } else {
            this.cardReveal.style.opacity = '1';
            this.cardReveal.style.transform = 'translate(-50%, -50%) scale(1)';
        }

        // 打字动画：在内存中按顺序拼接后再写入，保证 52 句格式正确排列
        let charIndex = 0;
        const typeInterval = setInterval(() => {
            if (charIndex < fullText.length) {
                charIndex++;
                this.cardText.textContent = fullText.slice(0, charIndex);
            } else {
                clearInterval(typeInterval);
            }
        }, 30);
    }

    hideCardReveal() {
        if (typeof gsap !== 'undefined') {
            gsap.to(this.cardReveal, {
                opacity: 0,
                scale: 0.9,
                duration: 0.3,
                onComplete: () => {
                    this.cardReveal.style.pointerEvents = 'none';
                    this.confirmButton.style.pointerEvents = 'none';
                }
            });
        } else {
            this.cardReveal.style.opacity = '0';
            this.cardReveal.style.pointerEvents = 'none';
            this.confirmButton.style.pointerEvents = 'none';
        }
    }

    showTransition() {
        // 更新过渡文字
        this.transitionText.textContent = '宝宝我爱的是你的，是真实的你，因为你本身就很好很好。';
        
        // 确保过渡窗口在卡片上方显示，不重合
        this.transitionText.style.top = '30%';
        this.transitionText.style.zIndex = '200';
        
        if (typeof gsap !== 'undefined') {
            gsap.to(this.transitionText, {
                opacity: 1,
                duration: 1.5,
                delay: 0.3,
                scale: 1,
                ease: "back.out(1.7)"
            });
            gsap.to(this.transitionText, {
                opacity: 0,
                duration: 1.5,
                delay: 3.5,
                scale: 0.9,
                onComplete: () => {
                    // 过渡完成后，确保卡片22可以正常显示
                    this.transitionText.style.zIndex = '0';
                }
            });
        } else {
            setTimeout(() => {
                this.transitionText.style.opacity = '1';
                setTimeout(() => {
                    this.transitionText.style.opacity = '0';
                    this.transitionText.style.zIndex = '0';
                }, 3500);
            }, 300);
        }
    }

    showFinal() {
        if (typeof gsap !== 'undefined') {
            gsap.to(this.finalText, {
                opacity: 1,
                duration: 3,
                delay: 1
            });
        } else {
            setTimeout(() => {
                this.finalText.style.opacity = '1';
            }, 1000);
        }
    }

}