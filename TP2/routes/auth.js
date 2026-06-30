const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const path = require('path');
const router = express.Router();

router.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'login.html'));
});

router.post('/login', (req, res) => {
    const {
        username,
        password
    } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user) {
        return res.status(401).send('Identifiants invalides');
    }

    const isValid = bcrypt.compareSync(password, user.password);

    if (!isValid) {
        return res.status(401).send('Identifiants invalides');
    }

    req.session.regenerate((err) => {
        if (err) {
            return res.status(500).send('Erreur serveur');
        }

        req.session.user = {
            id: user.id,
            username: user.username
        };

        res.redirect('/bat-computer');
    });
});

router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).send('Erreur lors de la deconnexion');
        }
        res.clearCookie('bat_identity');
        res.redirect('/auth/login');
    });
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

module.exports = router;