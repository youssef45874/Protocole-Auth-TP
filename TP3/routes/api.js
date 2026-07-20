const express = require('express');
const jwt = require('jsonwebtoken');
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
            expiresIn: '15s'
        }
    );

    res.setHeader('Set-Cookie', `token=${accessToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=15`);

    res.json({
        message: 'Token rafraichi'
    });
});

router.get('/user/me', checkJWT, (req, res) => {
    res.json({
        id: req.user.id,
        username: req.user.username
    });
});

module.exports = router;