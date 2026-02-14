// 音频管理系统：仅背景音乐 July - In Love 循环
export class AudioManager {
    constructor() {
        this.audioContext = null;
        this.bgm = null;
        this.initAudio();
    }

    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
        this.bgm = document.getElementById('bgm');
    }

    startAmbient() {
        // 背景音乐：July - In Love 一直循环播放
        if (this.bgm) {
            this.bgm.loop = true;
            this.bgm.volume = 0.45;
            this.bgm.play().catch(() => {});
        }
    }

    transitionToPhase2() {
        // 阶段切换，BGM 继续播放
    }

    playFinalChord() {
        if (!this.audioContext) return;

        // 播放一个温暖的持续和弦
        const frequencies = [220, 277, 330]; // A, C#, E
        frequencies.forEach((freq, index) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
            oscillator.type = 'sine';

            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.1, this.audioContext.currentTime + 2);
            gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime + 10);

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.start(this.audioContext.currentTime);
        });
    }
}