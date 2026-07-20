const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const qrcode = require('qrcode');
const {
    authenticator
} = require('@otplib/preset-v11');
const db = require('../config/db');
const checkJWT = require('../middlewares/checkJWT');
const path = require('path');
const router = express.Router();

router.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

router.post('/register', (req, res) => {
    const {
        username,
        password
    } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            error: 'Username et password requis'
        });
    }

    if (username !== username.trim()) {
        return res.status(400).json({
            error: 'Le username ne doit pas contenir d\'espaces'
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            error: 'Le password doit faire 8 caracteres ou plus'
        });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
        return res.status(409).json({
            error: 'Username deja utilise'
        });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, hashedPassword);

    res.status(201).json({
        message: 'Inscription reussie'
    });
});

router.post('/login', (req, res) => {
    const {
        username,
        password
    } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user) {
        return res.status(401).json({
            error: 'Identifiants invalides'
        });
    }

    const isValid = bcrypt.compareSync(password, user.password);
    if (!isValid) {
        return res.status(401).json({
            error: 'Identifiants invalides'
        });
    }

    if (user.two_factor_enabled === 0) {
        return res.status(403).json({
            error: 'Vous devez activer la 2FA avant de vous connecter'
        });
    }

    return res.json({
        requires2FA: true,
        username: user.username
    });
});

router.post('/logout', checkJWT, (req, res) => {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
        db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken);
    }

    res.setHeader('Set-Cookie', [
        'token=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0',
        'refreshToken=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'
    ]);

    res.json({
        message: 'Deconnecte'
    });
});

router.post('/2fa/setup', checkJWT, async (req, res) => {
    const userId = req.user.id;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

    const secret = authenticator.generateSecret();
    const uri = authenticator.keyuri(user.username, 'Batcave', secret);

    db.prepare('UPDATE users SET two_factor_secret = ? WHERE id = ?').run(secret, userId);

    const qrCodeImage = await qrcode.toDataURL(uri);

    res.json({
        qrCode: qrCodeImage,
        secret
    });
});

router.post('/2fa/confirm', checkJWT, (req, res) => {
    const {
        code
    } = req.body;
    const userId = req.user.id;

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

    if (!user.two_factor_secret) {
        return res.status(400).json({
            error: '2FA non initialisee'
        });
    }

    const isValid = authenticator.verify({
        token: code,
        secret: user.two_factor_secret
    });

    if (!isValid) {
        return res.status(401).json({
            error: 'Code invalide'
        });
    }

    db.prepare('UPDATE users SET two_factor_enabled = 1 WHERE id = ?').run(userId);

    res.json({
        message: '2FA activee avec succes'
    });
});

module.exports = router;