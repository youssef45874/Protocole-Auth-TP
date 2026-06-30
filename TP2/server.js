require('dotenv').config();
const express = require('express');
const session = require('express-session');
const authRouter = require('./routes/auth');
const db = require('./db');

const app = express();

app.use(express.json());
app.use(express.urlencoded({
    extended: true
}));
app.use(express.static('views'));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    name: 'bat_identity',
    cookie: {
        httpOnly: true,
        sameSite: 'strict',
        maxAge: 1800000
    }
}));

app.use('/auth', authRouter);

app.get('/bat-computer', require('./middlewares/authCheck'), (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">
            <title>Bat-Ordinateur</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
        </head>
        <body class="bg-dark text-light">
            <div class="container py-5">
                <h1 class="text-center">Bienvenue, Justicier ${req.session.user.username}</h1>
                <p class="text-center">Vous etes connecte au Bat-Ordinateur</p>
                <div class="text-center mt-4">
                    <a href="/auth/logout" class="btn btn-danger">Deconnexion</a>
                </div>
            </div>
        </body>
        </html>
    `);
});

app.listen(process.env.PORT, () => {
    console.log(`Serveur demarre sur http://localhost:${process.env.PORT}`);
});