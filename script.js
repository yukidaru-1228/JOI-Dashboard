function updateClock() {
    const now = new Date();
    
    // 時間の取得とフォーマット
    let hours = now.getHours();
    let minutes = now.getMinutes();
    
    // 分が1桁の場合は先頭に0をつける
    minutes = minutes < 10 ? '0' + minutes : minutes;
    
    document.getElementById('clock').textContent = `${hours}:${minutes}`;
    
    // 日付の取得とフォーマット
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    const month = now.getMonth() + 1;
    const date = now.getDate();
    const day = days[now.getDay()];
    
    document.getElementById('date').textContent = `${month}月${date}日(${day})`;
}

// 読み込み時にすぐ実行
updateClock();

// 1秒ごとに更新
setInterval(updateClock, 1000);

// --- 壁紙変更ロジック ---
const wallpaperInput = document.getElementById('wallpaper-input');
const changeWallpaperBtn = document.getElementById('change-wallpaper-btn');

// ページ読み込み時に保存された壁紙を復元
const savedWallpaper = localStorage.getItem('customWallpaper');
if (savedWallpaper) {
    document.body.style.backgroundImage = `url(${savedWallpaper})`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundPosition = 'center';
}

changeWallpaperBtn.addEventListener('click', () => {
    wallpaperInput.click();
});

wallpaperInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            // localStorageの容量制限（約5MB）対策として画像をCanvasで圧縮
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // フルHD程度のサイズに制限
            const MAX_WIDTH = 1920;
            const MAX_HEIGHT = 1080;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            // WebPまたはJPEG形式で軽量化してDataURL化
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            
            // 背景に適用
            document.body.style.backgroundImage = `url(${dataUrl})`;
            document.body.style.backgroundSize = 'cover';
            document.body.style.backgroundPosition = 'center';
            
            // ブラウザに保存
            try {
                localStorage.setItem('customWallpaper', dataUrl);
            } catch (err) {
                console.error("壁紙の保存に失敗しました", err);
                alert("画像サイズが大きすぎるため、次回起動時に保存されない可能性があります。");
            }
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

// --- JOI 隠しコマンド＆3Dカルーセルロジック ---

// キー入力履歴
let keyHistory = [];
const secretCode = ['j', 'o', 'i'];

// UI要素の取得
const joiOverlay = document.getElementById('joi-overlay');
const joiContainer = document.getElementById('joi-container');
const qrHotspot = document.getElementById('qr-hotspot');
const carousel = document.getElementById('carousel');
const carouselItems = document.querySelectorAll('.carousel-item');
const cutinOverlay = document.getElementById('cutin-overlay');
const topBand = document.getElementById('top-band');
const bottomBand = document.getElementById('bottom-band');

// カルーセルの初期設定（円状に配置）
const numItems = carouselItems.length;
const angle = 360 / numItems;
// 半径の計算： 新しいアプリサイズ(32px)に合わせて調整
const radius = 28; 

carouselItems.forEach((item, index) => {
    const itemAngle = angle * index;
    item.style.transform = `rotateY(${itemAngle}deg) translateZ(${radius}px)`;
});

// キー入力検知
window.addEventListener('keydown', (e) => {
    // 履歴に追加
    keyHistory.push(e.key.toLowerCase());
    // 直近の入力だけ保持
    if (keyHistory.length > secretCode.length) {
        keyHistory.shift();
    }
    // 配列が一致するか判定
    if (keyHistory.join('') === secretCode.join('')) {
        activateJoiMode();
    }
});

function activateJoiMode() {
    keyHistory = []; // リセット
    
    // カットインを表示
    cutinOverlay.classList.add('active');
    
    // リフローを強制してCSSトランジションを確実に効かせる
    void cutinOverlay.offsetWidth;
    
    // 1. まず上段(JOI)が登場
    topBand.classList.add('enter');
    
    // 2. 0.4秒遅れて下段(Version!)が登場（間隔を広げる）
    setTimeout(() => {
        bottomBand.classList.add('enter');
    }, 400);
    
    // 3. 両方が完全に画面を覆い尽くしたタイミング（上段から約0.8秒後）で、裏側でJOI画面をアクティブに
    setTimeout(() => {
        joiOverlay.classList.add('active');
        startFireworks(); // 花火を開始
    }, 800);
    
    // 4. 完全に揃ってから約1秒間停止し、その後退場
    setTimeout(() => {
        topBand.classList.replace('enter', 'exit');
        bottomBand.classList.replace('enter', 'exit');
        
        // 5. 退場アニメーション完了後（0.4秒後）に不要なクラスをリセット
        setTimeout(() => {
            cutinOverlay.classList.remove('active');
            topBand.classList.remove('exit');
            bottomBand.classList.remove('exit');
        }, 400);
    }, 1800); // 0.8s(登場完了) + 1.0s(停止) = 1.8s後
}

// ホットスポットクリックでズーム
qrHotspot.addEventListener('click', (e) => {
    // すでにズームしている場合は無視（カルーセルのドラッグと干渉させないため）
    if (!joiContainer.classList.contains('zoomed')) {
        joiContainer.classList.add('zoomed');
    }
});

// ドラッグによる回転操作
let isDragging = false;
let startX = 0;
let currentRotation = 0;
let baseRotation = 0;

carousel.parentElement.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    baseRotation = currentRotation;
    carousel.style.transition = 'none'; // ドラッグ中は即座に追従させる
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX;
    // 移動量に応じて回転角度を計算（感度調整）
    currentRotation = baseRotation + deltaX * 1.5; 
    carousel.style.transform = `rotateY(${currentRotation}deg)`;
});

window.addEventListener('mouseup', () => {
    if (isDragging) {
        isDragging = false;
        carousel.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
        
        // 最も近いアイテムが正面に来るようにスナップさせる
        const snapAngle = Math.round(currentRotation / angle) * angle;
        currentRotation = snapAngle;
        carousel.style.transform = `rotateY(${currentRotation}deg)`;
    }
});

// マウスホイール・トラックパッドのスワイプ（スクロール）による回転操作
let wheelTimeout;
window.addEventListener('wheel', (e) => {
    if (!joiContainer.classList.contains('zoomed')) return; // ズームしていない時は無効
    
    // スクロール量（横・縦のどちらか大きい方を取得）
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    
    carousel.style.transition = 'none'; // スクロール中は即座に追従させる
    currentRotation -= delta * 0.3; // スクロール量に応じて回転角度を計算（感度調整）
    carousel.style.transform = `rotateY(${currentRotation}deg)`;
    
    // スクロールが止まったらスナップさせる
    clearTimeout(wheelTimeout);
    wheelTimeout = setTimeout(() => {
        carousel.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
        const snapAngle = Math.round(currentRotation / angle) * angle;
        currentRotation = snapAngle;
        carousel.style.transform = `rotateY(${currentRotation}deg)`;
    }, 150);
}, { passive: true });

// JOIモードを閉じる（Escキー）
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && joiOverlay.classList.contains('active')) {
        closeJoiMode();
    }
});

// JOIモードを閉じる（戻るボタン）
const joiBackBtn = document.getElementById('joi-back-btn');
joiBackBtn.addEventListener('click', () => {
    if (joiOverlay.classList.contains('active')) {
        closeJoiMode();
    }
});

function closeJoiMode() {
    joiOverlay.classList.remove('active');
    joiContainer.classList.remove('zoomed');
    currentRotation = 0;
    carousel.style.transform = `rotateY(0deg)`;
    stopFireworks(); // 花火を停止
}

// --- 花火アニメーションロジック ---
const fwCanvas = document.getElementById('fireworks-canvas');
const fwCtx = fwCanvas.getContext('2d');
let fwParticles = [];
let fwFireworks = [];
let fwAnimationId;

function resizeFwCanvas() {
    fwCanvas.width = window.innerWidth;
    fwCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeFwCanvas);

class Firework {
    constructor() {
        // 左右の余白（画面の左端25%か右端25%）からランダムに打ち上げ
        const isLeft = Math.random() < 0.5;
        this.x = isLeft ? Math.random() * (fwCanvas.width * 0.25) : fwCanvas.width - Math.random() * (fwCanvas.width * 0.25);
        this.y = fwCanvas.height;
        this.targetY = fwCanvas.height * 0.1 + Math.random() * (fwCanvas.height * 0.4); // 画面上部で爆発
        this.speed = 5 + Math.random() * 4;
        this.angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.3; // ほぼ真上
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
        this.hue = Math.random() * 360; // ランダムな色
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        // 頂点に達したら爆発
        if (this.vy >= 0 || this.y <= this.targetY) {
            this.explode();
            return false;
        }
        return true;
    }
    draw() {
        fwCtx.beginPath();
        fwCtx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
        fwCtx.fillStyle = `hsl(${this.hue}, 100%, 70%)`;
        fwCtx.fill();
    }
    explode() {
        const numParticles = 60 + Math.random() * 40;
        for (let i = 0; i < numParticles; i++) {
            fwParticles.push(new FwParticle(this.x, this.y, this.hue));
        }
    }
}

class FwParticle {
    constructor(x, y, hue) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.friction = 0.95; // 空気抵抗
        this.gravity = 0.08;  // 重力
        this.alpha = 1;
        this.hue = hue + (Math.random() - 0.5) * 40; // 色を少しばらけさせる
    }
    update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= 0.012; // 徐々に消える
        return this.alpha > 0;
    }
    draw() {
        fwCtx.save();
        fwCtx.globalAlpha = this.alpha;
        fwCtx.beginPath();
        fwCtx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
        fwCtx.fillStyle = `hsl(${this.hue}, 100%, 60%)`;
        fwCtx.fill();
        fwCtx.restore();
    }
}

function fwLoop() {
    // 軌跡を残すための透明化処理（黒塗りではなく徐々に透明にする）
    fwCtx.globalCompositeOperation = 'destination-out';
    fwCtx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    fwCtx.fillRect(0, 0, fwCanvas.width, fwCanvas.height);
    
    // 花火を描画する時は合成モードを戻す（加算合成で明るく）
    fwCtx.globalCompositeOperation = 'lighter';
    
    // ランダムな確率で打ち上げ（5%の確率）
    if (Math.random() < 0.05) {
        fwFireworks.push(new Firework());
    }
    
    fwFireworks = fwFireworks.filter(fw => fw.update());
    fwFireworks.forEach(fw => fw.draw());
    
    fwParticles = fwParticles.filter(p => p.update());
    fwParticles.forEach(p => p.draw());
    
    fwAnimationId = requestAnimationFrame(fwLoop);
}

function startFireworks() {
    if (!fwAnimationId) {
        resizeFwCanvas();
        fwLoop();
    }
}

function stopFireworks() {
    if (fwAnimationId) {
        cancelAnimationFrame(fwAnimationId);
        fwAnimationId = null;
    }
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    fwFireworks = [];
    fwParticles = [];
}

// --- アプリ内ブラウザ機能 ---
const inAppBrowser = document.getElementById('in-app-browser');
const browserIframe = document.getElementById('browser-iframe');
const browserTitle = document.getElementById('browser-title');
const browserCloseBtn = document.getElementById('browser-close-btn');
const browserExternalBtn = document.getElementById('browser-external-btn');

let currentAppUrl = '';

// ダッシュボードとJOIモード両方のすべてのアプリリンクを取得
const appLinks = document.querySelectorAll('.app-item[href], .carousel-item[href]');

appLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        currentAppUrl = link.href;
        
        // URLにポータルサイトが含まれている場合のみスマホフレーム内で開く
        if (currentAppUrl.includes('portal.gairon.org')) {
            e.preventDefault(); // 新しいタブで開くのを一旦キャンセル
            
            // タイトルの取得（アイコンの下の文字、または画像alt）
            let titleText = "Web App";
            const span = link.querySelector('span');
            if (span) {
                titleText = span.innerText;
            } else {
                const img = link.querySelector('img');
                if (img && img.alt) titleText = img.alt;
            }
            
            // JOIモードからクリックされた場合は、JOIモードを終了させる
            if (typeof joiOverlay !== 'undefined' && joiOverlay.classList.contains('active')) {
                closeJoiMode();
            }
            
            // iframeのsrcを設定して表示
            browserTitle.innerText = titleText;
            browserIframe.src = currentAppUrl;
            inAppBrowser.classList.add('active');
        }
        // ポータル以外はそのまま別タブで開く（デフォルト挙動を許可するため何もしない）
    });
});

// 閉じるボタン
browserCloseBtn.addEventListener('click', () => {
    inAppBrowser.classList.remove('active');
    // スライドダウンアニメーションが終わってからsrcを空にする
    setTimeout(() => {
        browserIframe.src = '';
    }, 400);
});

// ブラウザ（新しいタブ）で開くボタン
browserExternalBtn.addEventListener('click', () => {
    window.open(currentAppUrl, '_blank');
});
