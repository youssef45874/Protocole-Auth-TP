const getAuth = () => {
    const match = document.cookie.match(/auth=([^;]+)/);
    if (!match) return null;
    return atob(match[1]);
};

const auth = getAuth();
if (!auth) {
    window.location.href = '/register.html';
}

const headers = new Headers();
headers.set('Authorization', 'Basic ' + btoa(auth));

fetch('/api/me', {
        headers
    })
    .then(res => res.json())
    .then(data => {
        document.getElementById('welcome').textContent = 'Bienvenue, Justicier ' + data.username;
    });

fetch('/api/secrets', {
        headers
    })
    .then(res => res.json())
    .then(secrets => {
        const container = document.getElementById('secrets');
        secrets.forEach(item => {
            const card = document.createElement('div');
            card.className = 'col-md-4';
            card.innerHTML = `
                <div class="card bg-secondary">
                    <div class="card-body text-center">
                        <i class="${item.icon} fa-3x mb-2"></i>
                        <h5 class="card-title">${item.name}</h5>
                        <p class="card-text">${item.desc}</p>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    });

document.getElementById('reportForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const content = document.getElementById('reportContent').value;

    fetch('/api/reports', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + btoa(auth)
            },
            body: JSON.stringify({
                content
            })
        })
        .then(res => res.json())
        .then(data => {
            document.getElementById('reportMessage').textContent = data.message;
            document.getElementById('reportContent').value = '';
        });
});