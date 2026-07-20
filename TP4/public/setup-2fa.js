const apiFetch = async (url, options = {}) => {
    const response = await fetch(url, options);

    if (response.status === 401) {
        const refresh = await fetch('/api/auth/refresh', {
            method: 'POST'
        });
        if (!refresh.ok) {
            window.location.href = '/login.html';
            return;
        }
        return fetch(url, options);
    }

    return response;
};

document.getElementById('btnGenerate').addEventListener('click', async () => {
    const response = await apiFetch('/auth/2fa/setup', {
        method: 'POST'
    });

    if (!response) return;

    const data = await response.json();

    document.getElementById('qrImage').src = data.qrCode;
    document.getElementById('secret').textContent = data.secret;
    document.getElementById('stepSetup').style.display = 'none';
    document.getElementById('stepQR').style.display = 'block';
});

document.getElementById('confirmForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const code = document.getElementById('totpCode').value;
    const message = document.getElementById('message');

    const response = await apiFetch('/auth/2fa/confirm', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            code
        })
    });

    if (!response) return;

    const data = await response.json();

    if (response.ok) {
        message.className = 'mt-3 text-center text-success';
        message.textContent = data.message + ' - Vous pouvez maintenant vous connecter';
    } else {
        message.className = 'mt-3 text-center text-danger';
        message.textContent = data.error;
    }
});