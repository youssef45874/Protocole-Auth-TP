const express = require('express');
const bcrypt = require('bcrypt');
const db = require('./db');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.post('/register', (req, res) => {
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

app.listen(3000, () => {
    console.log('Serveur demarre sur http://localhost:3000');
});