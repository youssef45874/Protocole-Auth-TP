const express = require('express');
const bcrypt = require('bcrypt');
const db = require('./db');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Basic ')) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Batcave"');
        return res.status(401).json({
            error: 'Authentification requise'
        });
    }

    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
    const [username, password] = credentials.split(':');

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Batcave"');
        return res.status(401).json({
            error: 'Identifiants invalides'
        });
    }

    const isValid = bcrypt.compareSync(password, user.password);

    if (!isValid) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Batcave"');
        return res.status(401).json({
            error: 'Identifiants invalides'
        });
    }

    req.user = user;
    next();
};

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

app.get('/bat-computer', authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'private', 'bat-computer.html'));
});

app.get('/api/secrets', authMiddleware, (req, res) => {
    const secrets = [{
            name: 'Batarang',
            desc: 'Arme de jet',
            icon: 'fa-shuriken'
        },
        {
            name: 'Batmobile',
            desc: 'Vehicule de combat',
            icon: 'fa-car'
        },
        {
            name: 'Batgrappin',
            desc: 'Grappin retractable',
            icon: 'fa-anchor'
        }
    ];
    res.json(secrets);
});

app.get('/api/me', authMiddleware, (req, res) => {
    res.json({
        id: req.user.id,
        username: req.user.username
    });
});

app.post('/api/reports', authMiddleware, (req, res) => {
    const {
        content
    } = req.body;
    const userId = req.user.id;

    db.prepare('INSERT INTO reports (user_id, content) VALUES (?, ?)').run(userId, content);

    res.status(201).json({
        message: 'Rapport enregistre'
    });
});

app.get('/logout', (req, res) => {
    res.setHeader('WWW-Authenticate', 'Basic realm="Batcave"');
    res.status(401).json({
        message: 'Deconnecte'
    });
});

app.listen(3000, () => {
    console.log('Serveur demarre sur http://localhost:3000');
});