// UPDATE this URL once aws2 is deployed via SAM (sam deploy --guided → ApiUrl output)
const API_BASE = 'https://r941dqgvrc.execute-api.us-east-1.amazonaws.com/prod';

function getTokenFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('token');
}

function showMessage(text, type) {
    var el = document.getElementById('reset-message');
    el.textContent = text;
    el.className = 'reset-message ' + type;
}

function hideForm() {
    document.getElementById('reset-form').style.display = 'none';
}

function submitReset(token) {
    var pw = document.getElementById('new-password').value;
    var cpw = document.getElementById('confirm-password').value;
    var btn = document.getElementById('reset-btn');

    if (!pw) {
        showMessage('Please enter a new password.', 'error');
        return;
    }
    if (pw.length < 6) {
        showMessage('Password must be at least 6 characters.', 'error');
        return;
    }
    if (pw !== cpw) {
        showMessage('Passwords do not match.', 'error');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Resetting…';

    fetch(API_BASE + '/password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token, password: pw })
    })
    .then(function(res) {
        if (res.status === 200) {
            hideForm();
            showMessage('Your password has been reset. You can now log in with your new password.', 'success');
        } else {
            return res.json().then(function(data) {
                var msg = (data && data.message) ? data.message : 'This link is invalid or has expired. Please request a new password reset.';
                showMessage(msg, 'error');
                btn.disabled = false;
                btn.textContent = 'Reset Password';
            });
        }
    })
    .catch(function() {
        showMessage('Could not reach the server. Please try again.', 'error');
        btn.disabled = false;
        btn.textContent = 'Reset Password';
    });
}

document.addEventListener('DOMContentLoaded', function() {
    var token = getTokenFromUrl();

    if (!token) {
        hideForm();
        showMessage('No reset token found. Please use the link from your password reset email.', 'error');
        return;
    }

    document.getElementById('confirm-password').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') submitReset(token);
    });

    document.getElementById('reset-btn').addEventListener('click', function() {
        submitReset(token);
    });
});
