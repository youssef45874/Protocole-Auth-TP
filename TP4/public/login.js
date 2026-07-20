let pendingUsername = '';

document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const message = document.getElementById('message');

    const response = await fetch('/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username,
            password
        })
    });

    const data = await response.json();

    if (response.ok && data.requires2FA) {
        pendingUsername = data.username;
        document.getElementById('stepLogin').style.display = 'none';
        document.getElementById('step2FA').style.display = 'block';
    } else {
        message.textContent = data.error;
    }
});

document.getElementById('twoFAForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const code = document.getElementById('totpCode').value;
    const message = document.getElementById('message');

    const response = await fetch('/api/verify-2fa', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: pendingUsername,
            code
        })
    });

    if (response.ok) {
        window.location.href = '/dashboard.html';
    } else {
        const data = await response.json();
        message.textContent = data.error;
    }
});