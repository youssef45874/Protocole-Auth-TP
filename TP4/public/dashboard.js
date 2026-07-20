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

const loadUser = async () => {
    const response = await apiFetch('/api/user/me');
    if (!response) return;

    const data = await response.json();
    document.getElementById('welcome').textContent = 'Bienvenue, Justicier ' + data.username;
};

loadUser();

document.getElementById('btnRefresh').addEventListener('click', loadUser);

document.getElementById('btnLogout').addEventListener('click', async () => {
    await fetch('/auth/logout', {
        method: 'POST'
    });
    window.location.href = '/login.html';
});