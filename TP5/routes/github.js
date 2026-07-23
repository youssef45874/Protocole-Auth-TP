const express = require('express');
const crypto = require('crypto');
const db = require('../config/db');
const router = express.Router();

const GITHUB_AUTH_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

router.get('/', (req, res) => {
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = state;

    const params = new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        redirect_uri: process.env.GITHUB_CALLBACK_URL,
        scope: 'read:user user:email',
        state
    });

    res.redirect(`${GITHUB_AUTH_URL}?${params}`);
});

router.get('/callback', async (req, res) => {
    const {
        code,
        state,
        error
    } = req.query;

    if (error) {
        return res.redirect('/error.html');
    }

    if (state !== req.session.oauthState) {
        return res.redirect('/error.html');
    }

    const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            client_id: process.env.GITHUB_CLIENT_ID,
            client_secret: process.env.GITHUB_CLIENT_SECRET,
            code,
            redirect_uri: process.env.GITHUB_CALLBACK_URL
        })
    });

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    const userResponse = await fetch(GITHUB_USER_URL, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'User-Agent': 'Batcave-App'
        }
    });

    const userData = await userResponse.json();

    db.prepare(`
        INSERT INTO users (provider, provider_id, username, email)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(provider, provider_id) DO UPDATE SET username = excluded.username
    `).run('github', String(userData.id), userData.login, userData.email);

    const user = db.prepare('SELECT * FROM users WHERE provider = ? AND provider_id = ?').get('github', String(userData.id));

    req.session.user = {
        id: user.id,
        username: user.username,
        provider: 'github'
    };

    res.redirect('/dashboard.html');
});

module.exports = router;