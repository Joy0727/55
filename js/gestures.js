// MediaPipe手势检测系统
export class GestureDetector {
    constructor() {
        this.hands = null;
        this.camera = null;
        this.videoElement = null;
        this.isInitialized = false;
        this.currentGesture = 'none';
        this.gestureCallbacks = {
            open: null,
            pinch: null,
            fist: null,
            point: null
        };
    }

    async initialize() {
        try {
            // 检查MediaPipe是否可用
            if (typeof Hands === 'undefined' || typeof Camera === 'undefined') {
                console.warn('MediaPipe not available');
                return false;
            }

            // 创建video元素
            this.videoElement = document.createElement('video');
            this.videoElement.style.display = 'none';
            document.body.appendChild(this.videoElement);

            this.hands = new Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                }
            });

            this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });

            this.hands.onResults((results) => {
                this.processResults(results);
            });

            // 尝试获取摄像头
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 }
            });

            this.videoElement.srcObject = stream;
            this.videoElement.play();

            this.camera = new Camera(this.videoElement, {
                onFrame: async () => {
                    await this.hands.send({ image: this.videoElement });
                },
                width: 640,
                height: 480
            });

            this.camera.start();
            this.isInitialized = true;
            return true;
        } catch (error) {
            console.warn('Gesture detection failed, falling back to mouse mode:', error);
            this.isInitialized = false;
            return false;
        }
    }

    processResults(results) {
        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            this.currentGesture = 'none';
            return;
        }

        const landmarks = results.multiHandLandmarks[0];
        const gesture = this.detectGesture(landmarks);

        if (gesture !== this.currentGesture) {
            this.currentGesture = gesture;
            this.triggerGestureCallback(gesture);
        }
    }

    detectGesture(landmarks) {
        // 简化的手势检测逻辑
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        const ringTip = landmarks[16];
        const pinkyTip = landmarks[20];

        // 计算手指是否张开
        const thumbOpen = thumbTip.y < landmarks[3].y;
        const indexOpen = indexTip.y < landmarks[6].y;
        const middleOpen = middleTip.y < landmarks[10].y;
        const ringOpen = ringTip.y < landmarks[14].y;
        const pinkyOpen = pinkyTip.y < landmarks[18].y;

        const openFingers = [thumbOpen, indexOpen, middleOpen, ringOpen, pinkyOpen].filter(Boolean).length;

        // 检测捏合（拇指和食指接近）
        const pinchDistance = Math.sqrt(
            Math.pow(thumbTip.x - indexTip.x, 2) +
            Math.pow(thumbTip.y - indexTip.y, 2)
        );

        // 检测拳头（所有手指闭合）
        const fistDistance = Math.sqrt(
            Math.pow(indexTip.x - middleTip.x, 2) +
            Math.pow(indexTip.y - middleTip.y, 2)
        );

        if (openFingers >= 4 && pinchDistance > 0.05) {
            return 'open';
        } else if (pinchDistance < 0.03) {
            return 'pinch';
        } else if (openFingers <= 1) {
            return 'fist';
        } else if (indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
            return 'point';
        }

        return 'none';
    }

    triggerGestureCallback(gesture) {
        if (this.gestureCallbacks[gesture]) {
            this.gestureCallbacks[gesture]();
        }
    }

    onGesture(gesture, callback) {
        if (this.gestureCallbacks.hasOwnProperty(gesture)) {
            this.gestureCallbacks[gesture] = callback;
        }
    }

    stop() {
        if (this.camera) {
            this.camera.stop();
        }
    }
}