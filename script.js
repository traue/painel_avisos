// ============================================================
// Elementos DOM
// ============================================================
const messageEditor = document.getElementById('messageEditor');
const previewBox = document.getElementById('previewBox');
const includeClockCheckbox = document.getElementById('includeClock');
const includeDateCheckbox = document.getElementById('includeDate');
const includeCountdownCheckbox = document.getElementById('includeCountdown');
const includeQrCodeCheckbox = document.getElementById('includeQrCode');
const countdownConfig = document.getElementById('countdownConfig');
const countdownMinutesInput = document.getElementById('countdownMinutes');
const qrCodeConfig = document.getElementById('qrCodeConfig');
const qrCodeUrlInput = document.getElementById('qrCodeUrl');
const fontSizeSlider = document.getElementById('fontSizeSlider');
const fontSizeValue = document.getElementById('fontSizeValue');
const bgColorInput = document.getElementById('bgColor');
const fontColorInput = document.getElementById('fontColor');
const resetBgColorBtn = document.getElementById('resetBgColor');
const resetFontColorBtn = document.getElementById('resetFontColor');
const historyList = document.getElementById('historyList');
const announcementDisplay = document.getElementById('announcementDisplay');
const announcementText = document.getElementById('announcementText');
const announcementClock = document.getElementById('announcementClock');
const announcementDate = document.getElementById('announcementDate');
const announcementCountdown = document.getElementById('announcementCountdown');
const announcementQr = document.getElementById('announcementQr');
const generateBtn = document.getElementById('generateBtn');
const saveBtn = document.getElementById('saveBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const closeBtn = document.getElementById('closeBtn');
const darkModeToggle = document.getElementById('darkModeToggle');
const rotateBtn = document.getElementById('rotateBtn');
const rotateConfig = document.getElementById('rotateConfig');
const rotateIntervalInput = document.getElementById('rotateInterval');
const startRotateBtn = document.getElementById('startRotateBtn');
const toolbarButtons = document.querySelectorAll('.toolbar button');
const themeButtons = document.querySelectorAll('.btn-theme');

// ============================================================
// Constantes
// ============================================================
const DEFAULT_BG_COLOR = '#457b9d';
const DEFAULT_FONT_COLOR = '#1d3557';

// ============================================================
// Estado
// ============================================================
let clockInterval = null;
let countdownInterval = null;
let rotationInterval = null;
let isFullscreen = false;
let serverTimeOffset = 0;
const PUBLIC_TIME_ENDPOINT = 'https://worldtimeapi.org/api/ip';

// ============================================================
// Inicialização
// ============================================================
document.addEventListener('DOMContentLoaded', function () {
    loadHistory();
    loadDarkModePreference();

    // Event listeners principais
    generateBtn.addEventListener('click', generateAnnouncement);
    saveBtn.addEventListener('click', () => saveToHistory(false));
    clearHistoryBtn.addEventListener('click', clearAllHistory);
    closeBtn.addEventListener('click', closeAnnouncement);
    resetBgColorBtn.addEventListener('click', () => { bgColorInput.value = DEFAULT_BG_COLOR; });
    resetFontColorBtn.addEventListener('click', () => { fontColorInput.value = DEFAULT_FONT_COLOR; });

    // Dark mode
    darkModeToggle.addEventListener('click', toggleDarkMode);

    // Toolbar de formatação
    toolbarButtons.forEach(button => {
        button.addEventListener('click', function () {
            formatText(this.getAttribute('data-command'));
        });
    });

    // Temas rápidos
    themeButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            bgColorInput.value = this.dataset.bg;
            fontColorInput.value = this.dataset.font;
        });
    });

    // Toggle campos condicionais
    includeCountdownCheckbox.addEventListener('change', () => {
        countdownConfig.style.display = includeCountdownCheckbox.checked ? 'block' : 'none';
    });
    includeQrCodeCheckbox.addEventListener('change', () => {
        qrCodeConfig.style.display = includeQrCodeCheckbox.checked ? 'block' : 'none';
    });

    // Slider de fonte
    fontSizeSlider.addEventListener('input', () => {
        fontSizeValue.textContent = fontSizeSlider.value;
        updatePreview();
    });

    // Prévia ao vivo
    messageEditor.addEventListener('input', updatePreview);
    bgColorInput.addEventListener('input', updatePreview);
    fontColorInput.addEventListener('input', updatePreview);

    // Rotação
    rotateBtn.addEventListener('click', () => {
        rotateConfig.style.display = rotateConfig.style.display === 'none' ? 'block' : 'none';
    });
    startRotateBtn.addEventListener('click', startRotation);

    // Fullscreen exit
    document.addEventListener('fullscreenchange', exitHandler);
    document.addEventListener('webkitfullscreenchange', exitHandler);
    document.addEventListener('mozfullscreenchange', exitHandler);
    document.addEventListener('MSFullscreenChange', exitHandler);

    // Atalhos de teclado
    document.addEventListener('keydown', handleKeyboardShortcuts);
});

// ============================================================
// Atalhos de teclado
// ============================================================
function handleKeyboardShortcuts(e) {
    // ESC → fechar aviso
    if (e.key === 'Escape') {
        if (announcementDisplay.classList.contains('show')) {
            closeAnnouncement();
        }
    }
    // Ctrl+Enter → gerar aviso
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        generateAnnouncement();
    }
}

// ============================================================
// Modo escuro
// ============================================================
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    darkModeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('darkMode', isDark ? 'true' : 'false');
}

function loadDarkModePreference() {
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
        darkModeToggle.textContent = '☀️';
    }
}

// ============================================================
// Prévia ao vivo
// ============================================================
function updatePreview() {
    const content = messageEditor.innerHTML;
    if (!content.trim() || content === '<br>') {
        previewBox.innerHTML = '<span class="preview-placeholder">Digite algo acima para ver a prévia...</span>';
        return;
    }
    previewBox.innerHTML = content;
    previewBox.style.fontSize = fontSizeSlider.value * 0.4 + 'rem';
    previewBox.style.color = fontColorInput.value;
}

// ============================================================
// Formatação de texto
// ============================================================
function formatText(command) {
    document.execCommand(command, false, null);
    messageEditor.focus();
}

// ============================================================
// Clock / Sincronização
// ============================================================
async function fetchPublicTime() {
    try {
        const res = await fetch(PUBLIC_TIME_ENDPOINT, { cache: 'no-store' });
        if (!res.ok) throw new Error('Resposta não OK: ' + res.status);
        const data = await res.json();
        if (data && data.datetime) {
            const serverNow = new Date(data.datetime);
            if (isNaN(serverNow.getTime())) throw new Error('datetime inválido');
            return { success: true, serverNow };
        } else if (data && typeof data.unixtime === 'number') {
            return { success: true, serverNow: new Date(data.unixtime * 1000) };
        }
        throw new Error('Sem campos de tempo válidos');
    } catch (err) {
        console.warn('Hora pública indisponível:', err);
        return { success: false, serverNow: null };
    }
}

async function startClock(includeClock) {
    if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
    if (!includeClock) { announcementClock.style.display = 'none'; return; }

    announcementClock.style.display = 'block';
    const result = await fetchPublicTime();
    if (result.success && result.serverNow) {
        serverTimeOffset = result.serverNow.getTime() - Date.now();
    } else {
        serverTimeOffset = 0;
    }
    updateClock();
    clockInterval = setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date(Date.now() + serverTimeOffset);
    announcementClock.textContent = now.toLocaleTimeString('pt-BR');
}

function nowWithOffset() {
    return new Date(Date.now() + serverTimeOffset);
}

// ============================================================
// Countdown / Temporizador
// ============================================================
function startCountdown(minutes) {
    if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
    if (!minutes || minutes <= 0) { announcementCountdown.style.display = 'none'; return; }

    announcementCountdown.style.display = 'block';
    announcementCountdown.classList.remove('expired');
    let remaining = Math.round(minutes * 60);

    function tick() {
        if (remaining <= 0) {
            announcementCountdown.textContent = '⏰ Tempo esgotado!';
            announcementCountdown.classList.add('expired');
            clearInterval(countdownInterval);
            countdownInterval = null;
            return;
        }
        const m = Math.floor(remaining / 60);
        const s = remaining % 60;
        announcementCountdown.textContent = `⏱️ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        remaining--;
    }

    tick();
    countdownInterval = setInterval(tick, 1000);
}

function stopCountdown() {
    if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
    announcementCountdown.style.display = 'none';
    announcementCountdown.classList.remove('expired');
}

// ============================================================
// QR Code
// ============================================================
function showQrCode(url) {
    if (!url) { announcementQr.style.display = 'none'; return; }
    try {
        const qr = qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        announcementQr.innerHTML = qr.createImgTag(5, 0);
        announcementQr.style.display = 'block';
    } catch (err) {
        console.warn('Erro ao gerar QR Code:', err);
        announcementQr.style.display = 'none';
    }
}

// ============================================================
// Geração / Exibição / Fechamento de aviso
// ============================================================
function generateAnnouncement() {
    const content = messageEditor.innerHTML;
    if (!content.trim()) {
        alert('Por favor, digite uma mensagem antes de gerar o aviso.');
        return;
    }

    saveToHistory(true);
    showAnnouncement({
        content: content,
        includeClock: includeClockCheckbox.checked,
        includeDate: includeDateCheckbox.checked,
        includeCountdown: includeCountdownCheckbox.checked,
        countdownMinutes: parseInt(countdownMinutesInput.value, 10) || 10,
        includeQrCode: includeQrCodeCheckbox.checked,
        qrCodeUrl: qrCodeUrlInput.value.trim(),
        bgColor: bgColorInput.value,
        fontColor: fontColorInput.value,
        fontSize: parseFloat(fontSizeSlider.value)
    });
}

function showAnnouncement(opts) {
    // Texto
    announcementText.innerHTML = opts.content;
    announcementText.style.fontSize = (opts.fontSize || 2.5) + 'rem';

    // Cores
    applyAnnouncementColors(opts.bgColor || DEFAULT_BG_COLOR, opts.fontColor || DEFAULT_FONT_COLOR);

    // Data
    if (opts.includeDate) {
        const now = nowWithOffset();
        announcementDate.textContent = now.toLocaleDateString('pt-BR', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
        announcementDate.style.display = 'block';
    } else {
        announcementDate.style.display = 'none';
    }

    // Relógio
    startClock(Boolean(opts.includeClock));

    // Countdown
    if (opts.includeCountdown) {
        startCountdown(opts.countdownMinutes);
    } else {
        stopCountdown();
    }

    // QR Code
    if (opts.includeQrCode && opts.qrCodeUrl) {
        showQrCode(opts.qrCodeUrl);
    } else {
        announcementQr.style.display = 'none';
    }

    // Mostrar com animação
    announcementDisplay.classList.add('show');
    document.body.classList.add('fullscreen-mode');
    openFullscreen();
}

function applyAnnouncementColors(bgColor, fontColor) {
    announcementDisplay.style.background = bgColor;
    announcementText.style.color = fontColor;
    announcementDate.style.color = '#ffffff';
}

function openFullscreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) elem.requestFullscreen();
    else if (elem.mozRequestFullScreen) elem.mozRequestFullScreen();
    else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
    else if (elem.msRequestFullscreen) elem.msRequestFullscreen();
    isFullscreen = true;
}

function closeAnnouncement() {
    stopRotation();
    if (isFullscreen) closeFullscreen();
    announcementDisplay.classList.remove('show');
    document.body.classList.remove('fullscreen-mode');
    if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
    stopCountdown();
}

function closeFullscreen() {
    if (document.exitFullscreen) document.exitFullscreen();
    else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    else if (document.msExitFullscreen) document.msExitFullscreen();
    isFullscreen = false;
}

function exitHandler() {
    const fs = document.fullscreenElement || document.webkitIsFullScreen || document.mozFullScreen || document.msFullscreenElement;
    if (!fs) {
        isFullscreen = false;
        announcementDisplay.classList.remove('show');
        document.body.classList.remove('fullscreen-mode');
        if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
        stopCountdown();
        stopRotation();
    }
}

// ============================================================
// Rotação automática de avisos
// ============================================================
function startRotation() {
    const history = JSON.parse(localStorage.getItem('announcementHistory')) || [];
    if (history.length === 0) {
        alert('Nenhum aviso no histórico para rotacionar.');
        return;
    }

    const intervalSec = parseInt(rotateIntervalInput.value, 10) || 10;
    let index = 0;

    // Mostra o primeiro imediatamente
    showAnnouncementFromHistoryItem(history[index]);
    rotateConfig.style.display = 'none';

    rotationInterval = setInterval(() => {
        index = (index + 1) % history.length;
        // Atualiza conteúdo sem fechar/reabrir
        const item = history[index];
        announcementText.innerHTML = item.content;
        announcementText.style.fontSize = (item.fontSize || 2.5) + 'rem';
        applyAnnouncementColors(item.bgColor || DEFAULT_BG_COLOR, item.fontColor || DEFAULT_FONT_COLOR);

        if (Boolean(item.includeDate)) {
            const now = nowWithOffset();
            announcementDate.textContent = now.toLocaleDateString('pt-BR', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });
            announcementDate.style.display = 'block';
        } else {
            announcementDate.style.display = 'none';
        }
    }, intervalSec * 1000);
}

function stopRotation() {
    if (rotationInterval) { clearInterval(rotationInterval); rotationInterval = null; }
}

function showAnnouncementFromHistoryItem(item) {
    showAnnouncement({
        content: item.content,
        includeClock: Boolean(item.includeClock),
        includeDate: Boolean(item.includeDate),
        includeCountdown: false,
        countdownMinutes: 0,
        includeQrCode: Boolean(item.includeQrCode),
        qrCodeUrl: item.qrCodeUrl || '',
        bgColor: item.bgColor || DEFAULT_BG_COLOR,
        fontColor: item.fontColor || DEFAULT_FONT_COLOR,
        fontSize: item.fontSize || 2.5
    });
}

// ============================================================
// Histórico (salvar / carregar / excluir)
// ============================================================
function saveToHistory(silent = false) {
    const content = messageEditor.innerHTML;
    if (!content.trim()) {
        if (!silent) alert('Por favor, digite uma mensagem antes de salvar.');
        return;
    }

    const timestamp = nowWithOffset().toLocaleString('pt-BR');
    let history = JSON.parse(localStorage.getItem('announcementHistory')) || [];

    history.unshift({
        content: content,
        includeClock: includeClockCheckbox.checked,
        includeDate: includeDateCheckbox.checked,
        includeCountdown: includeCountdownCheckbox.checked,
        countdownMinutes: parseInt(countdownMinutesInput.value, 10) || 10,
        includeQrCode: includeQrCodeCheckbox.checked,
        qrCodeUrl: qrCodeUrlInput.value.trim(),
        bgColor: bgColorInput.value,
        fontColor: fontColorInput.value,
        fontSize: parseFloat(fontSizeSlider.value),
        timestamp: timestamp,
        id: Date.now()
    });

    localStorage.setItem('announcementHistory', JSON.stringify(history));
    loadHistory();

    if (!silent) alert('Aviso salvo no histórico com sucesso!');
}

function loadHistory() {
    const history = JSON.parse(localStorage.getItem('announcementHistory')) || [];
    historyList.innerHTML = '';

    if (history.length === 0) {
        historyList.innerHTML = '<div class="empty-history">Nenhum aviso salvo no histórico</div>';
        return;
    }

    history.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';

        const meta = [];
        meta.push(item.includeClock ? 'Com relógio' : 'Sem relógio');
        if (item.includeDate) meta.push('Com data');
        if (item.includeCountdown) meta.push('Temporizador');
        if (item.includeQrCode && item.qrCodeUrl) meta.push('QR Code');

        const qrUrlDisplay = item.qrCodeUrl
            ? `<div class="history-qr-url" title="${item.qrCodeUrl}">${item.qrCodeUrl}</div>`
            : '';

        historyItem.innerHTML = `
            <div class="history-content">
                <div class="history-date">${item.timestamp}</div>
                <div class="history-text">${item.content}</div>
                ${qrUrlDisplay}
                <div class="history-meta">${meta.join(' ∙ ')}</div>
            </div>
            <div class="history-actions">
                <button onclick="replayAnnouncement(${item.id})" title="Reproduzir">▶️</button>
                <button onclick="deleteAnnouncement(${item.id})" title="Excluir">🗑️</button>
            </div>
        `;
        historyList.appendChild(historyItem);
    });
}

function replayAnnouncement(id) {
    const history = JSON.parse(localStorage.getItem('announcementHistory')) || [];
    const item = history.find(i => i.id === id);
    if (!item) return;

    showAnnouncement({
        content: item.content,
        includeClock: Boolean(item.includeClock),
        includeDate: Boolean(item.includeDate),
        includeCountdown: Boolean(item.includeCountdown),
        countdownMinutes: item.countdownMinutes || 10,
        includeQrCode: Boolean(item.includeQrCode),
        qrCodeUrl: item.qrCodeUrl || '',
        bgColor: item.bgColor || DEFAULT_BG_COLOR,
        fontColor: item.fontColor || DEFAULT_FONT_COLOR,
        fontSize: item.fontSize || 2.5
    });
}

function deleteAnnouncement(id) {
    if (!confirm('Tem certeza que deseja excluir este aviso do histórico?')) return;
    let history = JSON.parse(localStorage.getItem('announcementHistory')) || [];
    history = history.filter(item => item.id !== id);
    localStorage.setItem('announcementHistory', JSON.stringify(history));
    loadHistory();
}

function clearAllHistory() {
    if (!confirm('Tem certeza que deseja limpar todo o histórico? Esta ação não pode ser desfeita.')) return;
    localStorage.removeItem('announcementHistory');
    loadHistory();
}

// ============================================================
// PWA — Service Worker
// ============================================================
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}