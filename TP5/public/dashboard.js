fetch('/api/me')
    .then(res => {
        if (!res.ok) window.location.href = '/index.html';
        return res.json();
    })
    .then(data => {
        document.getElementById('welcome').textContent = 'Bienvenue, ' + data.username;
        document.getElementById('provider').textContent = 'Connecte via ' + data.provider;
    });