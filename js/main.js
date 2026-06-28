// UPDATE this URL once aws2 is deployed via SAM (sam deploy --guided → ApiUrl output)
const API_BASE = 'https://r941dqgvrc.execute-api.us-east-1.amazonaws.com/prod';

const TRACKS = [
    'Track 1', 'Track 2', 'Track 3', 'Track 4',
    'Track 5', 'Drag Strip', 'Eboladrome', 'Spa'
];

const MODELS = [
    'Ferrari F1', 'Bugatti Chiron', 'Toyota Corolla', 'Red Bull x2010',
    'Lamborghini Huracan', 'BMW 7-Series', 'Porsche 919', 'Aston Martin Vantage GTE'
];

// ── Auth state ────────────────────────────────────────────────────────────────

function getToken() {
    return localStorage.getItem('ttr_auth_token');
}

function setToken(token) {
    localStorage.setItem('ttr_auth_token', token);
}

function clearToken() {
    localStorage.removeItem('ttr_auth_token');
    localStorage.removeItem('ttr_username');
}

function getUsername() {
    return localStorage.getItem('ttr_username');
}

function setUsername(name) {
    localStorage.setItem('ttr_username', name);
}

// ── Navigation ────────────────────────────────────────────────────────────────

function initNav() {
    document.querySelectorAll('.nav-item').forEach(function(item) {
        item.addEventListener('click', function() {
            const target = this.dataset.section;
            document.querySelectorAll('.nav-item').forEach(function(el) {
                el.classList.remove('selected');
            });
            this.classList.add('selected');
            document.querySelectorAll('.content-section').forEach(function(el) {
                el.classList.remove('active');
            });
            document.getElementById('section-' + target).classList.add('active');

            if (target === 'login') renderLoginSection();
        });
    });
}

// ── Login section ─────────────────────────────────────────────────────────────

function renderLoginSection() {
    const section = document.getElementById('section-login');
    const token = getToken();

    if (token) {
        const username = getUsername() || 'Unknown';
        section.innerHTML =
            '<div class="logged-in-info">' +
            '<strong>Signed in as</strong>' + escHtml(username) +
            '<br><br>You are logged in. Your race times are being saved to the global leaderboard.' +
            '</div>' +
            '<button class="logout-btn" id="logout-btn">Sign out</button>';
        document.getElementById('logout-btn').addEventListener('click', function() {
            clearToken();
            renderLoginSection();
        });
    } else {
        section.innerHTML =
            '<div class="login-form">' +
            '<div>' +
            '<label for="login-id">Username or email</label>' +
            '<input type="text" id="login-id" autocomplete="username" placeholder="username or email">' +
            '</div>' +
            '<div>' +
            '<label for="login-pw">Password</label>' +
            '<input type="password" id="login-pw" autocomplete="current-password" placeholder="password">' +
            '</div>' +
            '<button class="btn" id="login-btn">Sign in</button>' +
            '<div class="form-message" id="login-msg"></div>' +
            '</div>';

        document.getElementById('login-pw').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') submitLogin();
        });
        document.getElementById('login-btn').addEventListener('click', submitLogin);
    }
}

function submitLogin() {
    const id = document.getElementById('login-id').value.trim();
    const pw = document.getElementById('login-pw').value;
    const btn = document.getElementById('login-btn');
    const msg = document.getElementById('login-msg');

    if (!id || !pw) {
        showMsg(msg, 'Please enter your username/email and password.', 'error');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in…';
    showMsg(msg, '', '');

    fetch(API_BASE + '/user/authenticate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, password: pw })
    })
    .then(function(res) {
        return res.json().then(function(data) { return { status: res.status, data: data }; });
    })
    .then(function(r) {
        if (r.status === 200 && r.data.auth_token) {
            setToken(r.data.auth_token);
            setUsername(id);
            renderLoginSection();
        } else {
            showMsg(msg, 'Invalid username or password.', 'error');
            btn.disabled = false;
            btn.textContent = 'Sign in';
        }
    })
    .catch(function() {
        showMsg(msg, 'Could not reach the server. Please try again.', 'error');
        btn.disabled = false;
        btn.textContent = 'Sign in';
    });
}

// ── Leaderboard section ───────────────────────────────────────────────────────

function initLeaderboard() {
    const trackSel = document.getElementById('lb-track');
    const modelSel = document.getElementById('lb-model');

    TRACKS.forEach(function(name, i) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = name;
        trackSel.appendChild(opt);
    });

    MODELS.forEach(function(name, i) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = name;
        modelSel.appendChild(opt);
    });

    document.getElementById('lb-load-btn').addEventListener('click', loadLeaderboard);
}

function loadLeaderboard() {
    const trackId = document.getElementById('lb-track').value;
    const modelId = document.getElementById('lb-model').value;
    const status = document.getElementById('lb-status');
    const tableWrap = document.getElementById('lb-table-wrap');

    status.textContent = 'Loading…';
    tableWrap.innerHTML = '';

    fetch(API_BASE + '/leaderboard/get-model-track?track_id=' + trackId + '&model_id=' + modelId)
    .then(function(res) {
        return res.json().then(function(data) { return { status: res.status, data: data }; });
    })
    .then(function(r) {
        if (r.status !== 200) {
            status.textContent = 'Failed to load leaderboard.';
            return;
        }
        const entries = r.data.entries || r.data;
        if (!entries || entries.length === 0) {
            status.textContent = 'No times recorded yet for this track/car combination.';
            return;
        }
        status.textContent = '';
        tableWrap.innerHTML = buildTable(entries);
    })
    .catch(function() {
        status.textContent = 'Could not reach the server. Please try again.';
    });
}

function buildTable(entries) {
    var html = '<table class="leaderboard-table"><thead><tr>' +
        '<th>#</th><th>Player</th><th>Time</th>' +
        '</tr></thead><tbody>';
    entries.forEach(function(entry) {
        var rank = entry.rank;
        var rankClass = rank <= 3 ? ' class="rank-' + rank + '"' : '';
        html += '<tr' + rankClass + '>' +
            '<td>' + rank + '</td>' +
            '<td>' + escHtml(entry.name || entry.username || 'Unknown') + '</td>' +
            '<td>' + formatTime(entry.time) + '</td>' +
            '</tr>';
    });
    html += '</tbody></table>';
    return html;
}

function formatTime(ms) {
    if (ms == null) return '—';
    var totalSeconds = Math.floor(ms / 1000);
    var millis = ms % 1000;
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = totalSeconds % 60;
    return (minutes > 0 ? minutes + ':' : '') +
        (minutes > 0 ? String(seconds).padStart(2, '0') : seconds) +
        '.' + String(millis).padStart(3, '0');
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function escHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function showMsg(el, text, type) {
    el.textContent = text;
    el.className = 'form-message' + (type ? ' ' + type : '');
}

// ── Boot ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function() {
    initNav();
    initLeaderboard();
});
