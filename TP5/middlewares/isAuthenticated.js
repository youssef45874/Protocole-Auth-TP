const isAuthenticated = (req, res, next) => {
    if (!req.session.user) {
        return res.status(401).redirect('/index.html');
    }
    next();
};

module.exports = isAuthenticated;