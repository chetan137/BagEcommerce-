const express = require('express');
const passport = require('passport');
const router = express.Router();

router.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    req.flash('success', `Welcome ${req.user.username} into KAJWA :)`);

let redirectUrl = res.locals.redirectUrl || "/listings";

res.redirect(redirectUrl);
  }
);

router.get('/auth/google/callback', (req, res) => {
  req.flash('error', 'Google authentication failed. Please try again.');
  res.redirect('/login');
});
module.exports = router;
