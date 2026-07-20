document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const message = document.getElementById('message');

    const response = await fetch('/auth/register', {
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

    if (response.ok) {
        message.className = 'mt-3 text-center text-success';
        message.textContent = data.message + ' - Connectez-vous pour activer la 2FA';
    } else {
        message.className = 'mt-3 text-center text-danger';
        message.textContent = data.error;
    }
});