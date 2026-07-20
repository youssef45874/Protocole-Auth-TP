const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const {
    authenticator
} = require('@otplib/preset-v11');
const db = require('../config/db');
const checkJWT = require('../middlewares/checkJWT');
const router = express.Router();

router.post('/auth/refresh', (req, res) => {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
        return res.status(401).json({
            error: 'Refresh token manquant'
        });
    }

    const storedToken = db.prepare('SELECT * FROM refresh_tokens WHERE token = ?').get(refreshToken);

    if (!storedToken) {
        return res.status(401).json({
            error: 'Refresh token invalide'
        });
    }

    if (storedToken.expires_at < Date.now()) {
        db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken);
        return res.status(401).json({
            error: 'Refresh token expire'
        });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(storedToken.user_id);

    const accessToken = jwt.sign({
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET, {
            expiresIn: '15m'
        }
    );

    res.setHeader('Set-Cookie', `token=${accessToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=900`);

    res.json({
        message: 'Token rafraichi'
    });
});

router.post('/verify-2fa', (req, res) => {
    const {
        username,
        code
    } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user || !user.two_factor_secret) {
        return res.status(401).json({
            error: 'Utilisateur invalide'
        });
    }

    const isValid = authenticator.verify({
        token: code,
        secret: user.two_factor_secret
    });

    if (!isValid) {
        return res.status(401).json({
            error: 'Code 2FA invalide'
        });
    }

    const accessToken = jwt.sign({
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET, {
            expiresIn: '15m'
        }
    );

    const refreshToken = crypto.randomBytes(64).toString('hex');
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

    db.prepare('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)').run(user.id, refreshToken, expiresAt);

    res.setHeader('Set-Cookie', [
        `token=${accessToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=900`,
        `refreshToken=${refreshToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${7 * 24 * 60 * 60}`
    ]);

    res.json({
        message: 'Connexion reussie'
    });
});

router.get('/user/me', checkJWT, (req, res) => {
    res.json({
        id: req.user.id,
        username: req.user.username
    });
});

module.exports = router;