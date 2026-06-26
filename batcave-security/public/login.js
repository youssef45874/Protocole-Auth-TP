document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const message = document.getElementById('message');

    const auth = btoa(username + ':' + password);

    const response = await fetch('/api/me', {
        method: 'GET',
        headers: {
            'Authorization': 'Basic ' + auth
        }
    });

    if (response.ok) {
        document.cookie = 'auth=' + auth + ';path=/';
        window.location.href = '/bat-computer';
    } else {
        message.className = 'mt-3 text-center text-danger';
        message.textContent = 'Identifiants invalides';
    }
});