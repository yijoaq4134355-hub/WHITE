const assets = [
    "Concept", "Memory", "Space", "Observation", 
    "Structure", "Echo", "Illusion", "Fragment"
];

let stepCount = 0;
let logicalX = 0;
let logicalY = 0;
const stepSize = 50; 

let phase = 1;
let zoom = 1;
let isCollapsed = false;

// 核心改动：现在不仅记录文字，还记录该物体生成的精确坐标
const createdHistory = [];

const world = document.getElementById('world');
const messageEl = document.getElementById('message');
const endingScreen = document.getElementById('ending-screen');

setTimeout(() => {
    if (stepCount === 0) messageEl.classList.add('hidden');
}, 3000);

function showMessage(text, duration = 3000) {
    messageEl.innerText = text;
    messageEl.classList.remove('hidden');
    if (duration > 0) {
        setTimeout(() => messageEl.classList.add('hidden'), duration);
    }
}

window.addEventListener('keydown', (e) => {
    if (isCollapsed) return;

    const key = e.key.toLowerCase();
    let moved = false;

    if (['w', 'a', 's', 'd'].includes(key)) {
        if (key === 'w') logicalY -= stepSize;
        if (key === 's') logicalY += stepSize;
        if (key === 'a') logicalX -= stepSize;
        if (key === 'd') logicalX += stepSize;
        moved = true;
    }

    if (moved) {
        stepCount++;
        spawnObject();
        updateCamera();
        checkPhases();
    }

    if (key === ' ' && phase === 4) {
        triggerTruth();
    }
});

function spawnObject() {
    const obj = document.createElement('div');
    obj.className = 'object';
    
    const word = assets[Math.floor(Math.random() * assets.length)];
    const num = String(stepCount).padStart(3, '0');
    const objectName = `${word} #${num}`;
    
    obj.innerText = objectName;

    const offsetX = (Math.random() - 0.5) * 40;
    const offsetY = (Math.random() - 0.5) * 40;

    const spawnX = logicalX + offsetX;
    const spawnY = logicalY + offsetY;

    // 记录每一步的数据，用于最后生成全景画
    createdHistory.push({
        text: objectName,
        x: spawnX,
        y: spawnY
    });

    obj.style.left = `${spawnX}px`;
    obj.style.top = `${spawnY}px`;

    world.appendChild(obj);
}

function updateCamera() {
    world.style.transform = `translate(${-logicalX}px, ${-logicalY}px) scale(${zoom})`;
}

function checkPhases() {
    if (stepCount === 1) messageEl.classList.add('hidden');
    
    if (stepCount === 50) showMessage("You created 50 structures.");
    if (stepCount === 100) showMessage("You created 100 structures.");
    if (stepCount === 150) showMessage("No structures existed before you moved.");
    
    if (stepCount === 200) {
        phase = 4; 
        const msgs = [
            "Where are you going?",
            "Have you actually left?",
            "Can a world exist before it is observed?",
            "Press SPACE to look back whenever you are ready."
        ];
        
        let delay = 0;
        msgs.forEach((msg, index) => {
            setTimeout(() => {
                showMessage(msg, index === msgs.length - 1 ? 0 : 3500);
            }, delay);
            delay += 4000;
        });
    }
}

function triggerTruth() {
    isCollapsed = true;
    messageEl.classList.add('hidden');

    zoom = 0.15; 
    world.style.transition = "transform 4s ease-in-out";
    updateCamera();

    setTimeout(() => {
        showMessage("You never explored.\n\nYou only created.", 4000);
    }, 4000);

    setTimeout(() => {
        const objects = document.querySelectorAll('.object');
        objects.forEach(obj => {
            obj.style.left = '0px';
            obj.style.top = '0px';
            obj.style.opacity = '0.2'; 
        });
        showMessage("Origin", 3000);
    }, 9000);

    setTimeout(() => {
        showEnding();
    }, 13000);
}

// 结局结算：将玩家的轨迹绘制成一幅缩略画
function showEnding() {
    const statsContainer = document.getElementById('stats');

    // 1. 动态计算玩家“画作”的最大边界
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    createdHistory.forEach(item => {
        if (item.x < minX) minX = item.x;
        if (item.x > maxX) maxX = item.x;
        if (item.y < minY) minY = item.y;
        if (item.y > maxY) maxY = item.y;
    });

    // 处理玩家走得极少的情况，防止数学错误
    if (minX === Infinity) { minX = 0; maxX = 1; minY = 0; maxY = 1; }

    const padding = 40;
    const drawWidth = maxX - minX;
    const drawHeight = maxY - minY;

    // 2. 设置画板大小（响应式）
    const canvasW = Math.min(window.innerWidth * 0.8, 600);
    const canvasH = Math.min(window.innerHeight * 0.4, 350);

    // 3. 计算自适应缩放比例，让无论多大的地图都能完美塞进画板里
    const scaleX = (canvasW - padding * 2) / (drawWidth || 1);
    const scaleY = (canvasH - padding * 2) / (drawHeight || 1);
    const scale = Math.min(scaleX, scaleY);

    // 插入带有 Canvas 画板的 HTML
    statsContainer.innerHTML = `
        <p>Step Count: ${stepCount}</p>
        <p style="font-size: 12px; color: #888; margin-top: 10px;">Your Creation:</p>
        <canvas id="map-canvas" width="${canvasW}" height="${canvasH}"></canvas>
        <p style="margin-top: 15px;"><strong>The world began when you moved.</strong></p>
    `;

    endingScreen.classList.remove('hidden');

    // 4. 开始在画板上作画
    const canvas = document.getElementById('map-canvas');
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // 遍历历史记录，将每一步等比例缩放后印在画板上
    createdHistory.forEach(item => {
        const cx = (item.x - minX) * scale + padding + (canvasW - padding * 2 - drawWidth * scale) / 2;
        const cy = (item.y - minY) * scale + padding + (canvasH - padding * 2 - drawHeight * scale) / 2;

        // 画一个代表轨迹的小点，加上淡淡的半透明文字。文字重叠时会形成类似墨迹的质感
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.3; // 文字半透明，形成云雾感
        ctx.font = "8px 'Courier New'"; 
        ctx.fillText(item.text, cx, cy);
    });
}