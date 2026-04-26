function updateClock() {
    const clockEl = document.getElementById('clock');
    const dateEl = document.getElementById('date');
    if (!clockEl || !dateEl) return;
    const now = new Date();
    let hours = now.getHours(), minutes = now.getMinutes();
    minutes = minutes < 10 ? '0' + minutes : minutes;
    clockEl.textContent = `${hours}:${minutes}`;
    const days = ['日', '月', '火', '水', '木', '金', '土'], month = now.getMonth() + 1, date = now.getDate(), day = days[now.getDay()];
    dateEl.textContent = `${month}月${date}日(${day})`;
}
updateClock();
setInterval(updateClock, 1000);

// --- 壁紙 ---
const wallpaperInput = document.getElementById('wallpaper-input');
const wallpaperBtn = document.getElementById('wallpaper-btn');
function applySavedWallpaper() {
    const savedWallpaper = localStorage.getItem('customWallpaper');
    if (savedWallpaper) {
        document.body.style.backgroundImage = `url(${savedWallpaper})`;
        document.body.style.backgroundSize = 'cover';
        document.body.style.backgroundPosition = 'center';
        document.body.style.backgroundAttachment = 'fixed';
    }
}
applySavedWallpaper();
if (wallpaperBtn) wallpaperBtn.addEventListener('click', () => wallpaperInput.click());
if (wallpaperInput) {
    wallpaperInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
                const MAX_WIDTH = 1280, MAX_HEIGHT = 720;
                let width = img.width, height = img.height;
                if (width > height) { if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; } }
                else { if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; } }
                canvas.width = width; canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                document.body.style.backgroundImage = `url(${dataUrl})`;
                document.body.style.backgroundSize = 'cover';
                document.body.style.backgroundPosition = 'center';
                try { localStorage.setItem('customWallpaper', dataUrl); } catch (err) {}
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// --- JOI & カルーセル ---
const joiOverlay = document.getElementById('joi-overlay');
const joiContainer = document.getElementById('joi-container');
const qrHotspot = document.getElementById('qr-hotspot');
const carousel = document.getElementById('carousel');
const carouselItems = document.querySelectorAll('.carousel-item');
const cutinOverlay = document.getElementById('cutin-overlay');
const topBand = document.getElementById('top-band');
const bottomBand = document.getElementById('bottom-band');

const secretCode = ['j', 'o', 'i'];
let keyHistory = [];
const numItems = carouselItems.length, angle = 360 / numItems, radius = 28; 

carouselItems.forEach((item, index) => {
    const itemAngle = angle * index;
    item.style.transform = `rotateY(${itemAngle}deg) translateZ(${radius}px)`;
});

window.addEventListener('keydown', (e) => {
    keyHistory.push(e.key.toLowerCase());
    if (keyHistory.length > secretCode.length) keyHistory.shift();
    if (keyHistory.join('') === secretCode.join('')) activateJoiMode();
});

function activateJoiMode() {
    keyHistory = [];
    if (!cutinOverlay) return;
    cutinOverlay.classList.add('active');
    setTimeout(() => { topBand.classList.add('enter'); }, 10);
    setTimeout(() => { bottomBand.classList.add('enter'); }, 400);
    setTimeout(() => {
        joiOverlay.classList.add('active');
        if (joiContainer) joiContainer.classList.remove('zoomed');
        startFireworks();
        topBand.classList.remove('enter'); topBand.classList.add('exit');
        bottomBand.classList.remove('enter'); bottomBand.classList.add('exit');
        setTimeout(() => {
            cutinOverlay.classList.remove('active');
            topBand.classList.remove('exit'); bottomBand.classList.remove('exit');
        }, 600);
    }, 1500);
}

function closeJoiMode() {
    if (joiOverlay) joiOverlay.classList.remove('active');
    if (joiContainer) joiContainer.classList.remove('zoomed');
    currentRotation = 0; if (carousel) carousel.style.transform = `rotateY(0deg)`;
    stopFireworks();
}

if (qrHotspot) {
    qrHotspot.addEventListener('click', (e) => {
        e.stopPropagation();
        if (joiContainer) joiContainer.classList.toggle('zoomed');
    });
}

let isDragging = false, startX = 0, currentRotation = 0, baseRotation = 0, wheelTimeout;
if (carousel) {
    const container = carousel.parentElement;
    container.addEventListener('mousedown', (e) => {
        if (!joiContainer.classList.contains('zoomed')) return;
        isDragging = true; startX = e.clientX; baseRotation = currentRotation;
        carousel.style.transition = 'none';
    });
    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - startX;
        currentRotation = baseRotation + deltaX * 1.5; 
        carousel.style.transform = `rotateY(${currentRotation}deg)`;
    });
    window.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            carousel.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
            const snapAngle = Math.round(currentRotation / angle) * angle;
            currentRotation = snapAngle;
            carousel.style.transform = `rotateY(${currentRotation}deg)`;
        }
    });
    window.addEventListener('wheel', (e) => {
        if (!joiContainer || !joiContainer.classList.contains('zoomed')) return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        carousel.style.transition = 'none';
        currentRotation -= delta * 0.3;
        carousel.style.transform = `rotateY(${currentRotation}deg)`;
        clearTimeout(wheelTimeout);
        wheelTimeout = setTimeout(() => {
            carousel.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
            const snapAngle = Math.round(currentRotation / angle) * angle;
            currentRotation = snapAngle;
            carousel.style.transform = `rotateY(${currentRotation}deg)`;
        }, 150);
    }, { passive: true });
}

const joiBackBtn = document.getElementById('joi-back-btn');
if (joiBackBtn) joiBackBtn.addEventListener('click', closeJoiMode);

// --- ブラウザ ---
const inAppBrowser = document.getElementById('in-app-browser');
const browserIframe = document.getElementById('browser-iframe');
const browserTitle = document.getElementById('browser-title');
const browserCloseBtn = document.getElementById('browser-close-btn');
const browserExternalBtn = document.getElementById('browser-external-btn');
let currentAppUrl = '';

function setupAppLinks() {
    const appLinks = document.querySelectorAll('.app-item[href], .carousel-item[href]');
    appLinks.forEach(link => {
        link.removeEventListener('click', handleAppLinkClick);
        link.addEventListener('click', handleAppLinkClick);
    });
}

function handleAppLinkClick(e) {
    e.stopPropagation();
    const url = this.href;
    if (url.includes('portal.gairon.org')) {
        e.preventDefault();
        currentAppUrl = url;
        if (joiOverlay && joiOverlay.classList.contains('active')) closeJoiMode();
        browserTitle.innerText = "Portal"; 
        browserIframe.src = url;
        inAppBrowser.classList.remove('minimized');
        inAppBrowser.classList.remove('from-minimized');
        inAppBrowser.classList.add('active');
    }
}

if (browserCloseBtn) {
    browserCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        inAppBrowser.classList.remove('active');
        inAppBrowser.classList.remove('minimized');
        inAppBrowser.classList.remove('from-minimized');
        setTimeout(() => { browserIframe.src = ''; }, 400);
    });
}

inAppBrowser.addEventListener('click', (e) => {
    if (inAppBrowser.classList.contains('minimized')) {
        e.stopPropagation();
        inAppBrowser.classList.add('from-minimized');
        inAppBrowser.classList.remove('minimized');
    }
});

document.addEventListener('click', (e) => {
    if (inAppBrowser.classList.contains('active') && !inAppBrowser.classList.contains('minimized') && !inAppBrowser.contains(e.target)) {
        inAppBrowser.classList.add('minimized');
    }
    if (menuContent) menuContent.classList.remove('active'); 
    if (customAppGrid) customAppGrid.classList.remove('delete-mode');
});

if (browserExternalBtn) browserExternalBtn.addEventListener('click', () => window.open(currentAppUrl, '_blank'));

// --- メニュー ---
const menuBtn = document.getElementById('menu-btn'), menuContent = document.getElementById('menu-content');
if (menuBtn && menuContent) menuBtn.addEventListener('click', (e) => { e.stopPropagation(); menuContent.classList.toggle('active'); });

const toggleDeleteModeBtn = document.getElementById('toggle-delete-mode-btn');
if (toggleDeleteModeBtn) {
    toggleDeleteModeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (customAppGrid) { customAppGrid.classList.toggle('delete-mode'); menuContent.classList.remove('active'); }
    });
}

// --- アプリ追加 ---
const addAppBtn = document.getElementById('add-app-btn'), addAppModal = document.getElementById('add-app-modal'), modalCancel = document.getElementById('modal-cancel'), modalSave = document.getElementById('modal-save');
const newAppNameInput = document.getElementById('new-app-name'), newAppUrlInput = document.getElementById('new-app-url'), customAppSection = document.getElementById('custom-app-section'), customAppGrid = document.getElementById('custom-app-grid');
let customApps = JSON.parse(localStorage.getItem('customApps')) || [];

function renderCustomApps() {
    if (!customAppSection || !customAppGrid) return;
    if (customApps.length === 0) { customAppSection.style.display = 'none'; return; }
    customAppSection.style.display = 'block';
    customAppGrid.innerHTML = '';
    customApps.forEach(app => {
        const appItem = document.createElement('a');
        appItem.href = app.url; appItem.target = '_blank'; appItem.className = 'app-item custom-app-item';
        appItem.innerHTML = `<div class="app-icon custom-icon"><img src="https://www.google.com/s2/favicons?domain=${new URL(app.url).hostname}&sz=128" alt="${app.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><i class="fa-solid fa-globe fallback-icon" style="display:none;"></i></div><span class="app-name">${app.name}</span><button class="delete-app-btn" onclick="deleteApp(event, ${app.id})">×</button>`;
        customAppGrid.appendChild(appItem);
    });
    setupAppLinks();
}
if (addAppBtn) addAppBtn.addEventListener('click', () => addAppModal.classList.add('active'));
if (modalCancel) modalCancel.addEventListener('click', () => addAppModal.classList.remove('active'));
if (modalSave) modalSave.addEventListener('click', () => {
    const name = newAppNameInput.value.trim(), url = newAppUrlInput.value.trim();
    if (name && url) {
        let formattedUrl = url; if (!/^https?:\/\//i.test(url)) formattedUrl = 'https://' + url;
        customApps.push({ name, url: formattedUrl, id: Date.now() });
        localStorage.setItem('customApps', JSON.stringify(customApps)); renderCustomApps(); addAppModal.classList.remove('active');
        newAppNameInput.value = ''; newAppUrlInput.value = '';
    }
});
window.deleteApp = function(e, id) { e.preventDefault(); e.stopPropagation(); if (confirm('削除しますか？')) { customApps = customApps.filter(a => a.id !== id); localStorage.setItem('customApps', JSON.stringify(customApps)); renderCustomApps(); } };
renderCustomApps();
setupAppLinks();

// --- 花火 ---
const fwCanvas = document.getElementById('fireworks-canvas'), fwCtx = fwCanvas ? fwCanvas.getContext('2d') : null;
let fwParticles = [], fwFireworks = [], fwAnimationId;
function resizeFwCanvas() { if (fwCanvas) { fwCanvas.width = window.innerWidth; fwCanvas.height = window.innerHeight; } }
window.addEventListener('resize', resizeFwCanvas);
class Firework {
    constructor() {
        const isLeft = Math.random() < 0.5;
        this.x = isLeft ? Math.random() * (window.innerWidth * 0.25) : window.innerWidth - Math.random() * (window.innerWidth * 0.25);
        this.y = window.innerHeight; this.targetY = window.innerHeight * 0.1 + Math.random() * (window.innerHeight * 0.4);
        this.speed = 5 + Math.random() * 4; this.angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.3;
        this.vx = Math.cos(this.angle) * this.speed; this.vy = Math.sin(this.angle) * this.speed; this.hue = Math.random() * 360;
    }
    update() { this.x += this.vx; this.y += this.vy; if (this.vy >= 0 || this.y <= this.targetY) { this.explode(); return false; } return true; }
    draw() { fwCtx.beginPath(); fwCtx.arc(this.x, this.y, 2.5, 0, Math.PI * 2); fwCtx.fillStyle = `hsl(${this.hue}, 100%, 70%)`; fwCtx.fill(); }
    explode() { for (let i = 0; i < 80; i++) fwParticles.push(new FwParticle(this.x, this.y, this.hue)); }
}
class FwParticle {
    constructor(x, y, hue) {
        this.x = x; this.y = y; const angle = Math.random() * Math.PI * 2, speed = Math.random() * 6 + 1;
        this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
        this.friction = 0.95; this.gravity = 0.08; this.alpha = 1; this.hue = hue + (Math.random() - 0.5) * 40;
    }
    update() { this.vx *= this.friction; this.vy *= this.friction; this.vy += this.gravity; this.x += this.vx; this.y += this.vy; this.alpha -= 0.012; return this.alpha > 0; }
    draw() { fwCtx.save(); fwCtx.globalAlpha = this.alpha; fwCtx.beginPath(); fwCtx.arc(this.x, this.y, 1.5, 0, Math.PI * 2); fwCtx.fillStyle = `hsl(${this.hue}, 100%, 60%)`; fwCtx.fill(); fwCtx.restore(); }
}
function fwLoop() {
    if (!fwCtx) return; fwCtx.globalCompositeOperation = 'destination-out'; fwCtx.fillStyle = 'rgba(0, 0, 0, 0.15)'; fwCtx.fillRect(0, 0, fwCanvas.width, fwCanvas.height);
    fwCtx.globalCompositeOperation = 'lighter'; if (Math.random() < 0.05) fwFireworks.push(new Firework());
    fwFireworks = fwFireworks.filter(fw => fw.update()); fwFireworks.forEach(fw => fw.draw());
    fwParticles = fwParticles.filter(p => p.update()); fwParticles.forEach(p => p.draw()); fwAnimationId = requestAnimationFrame(fwLoop);
}
function startFireworks() { if (!fwAnimationId) { resizeFwCanvas(); fwLoop(); } }
function stopFireworks() { if (fwAnimationId) { cancelAnimationFrame(fwAnimationId); fwAnimationId = null; } if (fwCtx) fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height); fwFireworks = []; fwParticles = []; }
