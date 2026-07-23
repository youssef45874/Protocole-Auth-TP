const express = require('express');
const crypto = require('crypto');
const db = require('../config/db');
const router = express.Router();

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USER_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

router.get('/', (req, res) => {
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = state;

    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        redirect_uri: process.env.GOOGLE_CALLBACK_URL,
        response_type: 'code',
        scope: 'openid email profile',
        state
    });

    res.redirect(`${GOOGLE_AUTH_URL}?${params}`);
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

    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            code,
            grant_type: 'authorization_code',
            redirect_uri: process.env.GOOGLE_CALLBACK_URL
        })
    });

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    const userResponse = await fetch(GOOGLE_USER_URL, {
        headers: {
            'Authorization': `Bearer ${accessToken}`
        }
    });

    const userData = await userResponse.json();

    db.prepare(`
        INSERT INTO users (provider, provider_id, username, email)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(provider, provider_id) DO UPDATE SET username = excluded.username, email = excluded.email
    `).run('google', userData.sub, userData.name, userData.email);

    const user = db.prepare('SELECT * FROM users WHERE provider = ? AND provider_id = ?').get('google', userData.sub);

    req.session.user = {
        id: user.id,
        username: user.username,
        provider: 'google'
    };

    res.redirect('/dashboard.html');
});

module.exports = router;