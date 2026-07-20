require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const authRouter = require('./routes/auth');
const apiRouter = require('./routes/api');

const app = express();

app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({
    extended: true
}));
app.use(cookieParser());
app.use(express.static('public'));

app.use('/auth', authRouter);
app.use('/api', apiRouter);

app.listen(process.env.PORT, () => {
    console.log(`Serveur demarre sur http://localhost:${process.env.PORT}`);
});