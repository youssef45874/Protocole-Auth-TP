const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');
const checkJWT = require('../middlewares/checkJWT');
const router = express.Router();

router.get('/login', (req, res) => {
    res.sendFile(require('path').join(__dirname, '..', 'public', 'login.html'));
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

    const accessToken = jwt.sign({
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET, {
            expiresIn: '15s'
        }
    );

    const refreshToken = crypto.randomBytes(64).toString('hex');
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

    db.prepare('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)').run(user.id, refreshToken, expiresAt);

    res.setHeader('Set-Cookie', [
        `token=${accessToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=15`,
        `refreshToken=${refreshToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${7 * 24 * 60 * 60}`
    ]);

    res.json({
        message: 'Connexion reussie'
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

router.post('/change-password', checkJWT, (req, res) => {
    const {
        oldPassword,
        newPassword
    } = req.body;
    const userId = req.user.id;

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

    const isValid = bcrypt.compareSync(oldPassword, user.password);
    if (!isValid) {
        return res.status(401).json({
            error: 'Ancien mot de passe incorrect'
        });
    }

    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{12,}$/;
    if (!regex.test(newPassword)) {
        return res.status(400).json({
            error: 'Le mot de passe doit contenir 12 caracteres, 1 majuscule, 1 minuscule, 1 chiffre et 1 caractere special'
        });
    }

    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, userId);

    res.json({
        message: 'Mot de passe modifie'
    });
});

module.exports = router;