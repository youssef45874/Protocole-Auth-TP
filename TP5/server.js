require('dotenv').config();
const express = require('express');
const session = require('express-session');
const githubRouter = require('./routes/github');
const googleRouter = require('./routes/google');
const isAuthenticated = require('./middlewares/isAuthenticated');
const path = require('path');

const app = express();

app.use(express.json());
app.use(express.urlencoded({
    extended: true
}));
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    name: 'bat_identity',
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 1800000
    }
}));

app.use(express.static('public'));

app.use('/auth/github', githubRouter);
app.use('/auth/google', googleRouter);

app.get('/api/me', isAuthenticated, (req, res) => {
    res.json(req.session.user);
});

app.get('/auth/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/index.html');
});

app.listen(process.env.PORT, () => {
    console.log(`Serveur demarre sur http://localhost:${process.env.PORT}`);
});