const express = require("express");
const router = express.Router();
const User= require("../models/user.js");
const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const nodemailer = require('nodemailer');

const wrapasync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const passport = require("passport");
const {saveRedirectUrl,isAdmin}= require("../middleware.js")

const userController =require("../controllers/users.js");






router.route("/signup")
.get((userController.signup_render))
.post( wrapasync(userController.signup));


router.get("/login",saveRedirectUrl,(userController.login_render));

router.post("/login",saveRedirectUrl,passport.authenticate("local",{failureRedirect:'/login',failureFlash:true}),userController.login);


router.get("/logout",(userController.logout));

router.get("/add-subadmin",isAdmin,(userController.subadmin_render));
router.post("/add-subadmin",isAdmin,(userController.subadmin_submit));

router.get('/',isAdmin,(userController.manage_user));
router.get('/edit/:userId',isAdmin,(userController.edit_user_render));
router.post('/edit/:userId',isAdmin,(userController.edit_user_submit));
router.post('/delete/:userId',isAdmin,(userController.delete_user));

router.get('/forgot',(userController.forget_user));
router.post('/forgot',(userController.forget_P_user));

router.get('/reset/:token',(userController.reset));
router.post('/reset/:token',(userController.reset_P));

router.get('/auth/google',(userController.google));
router.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login',failureFlash:true }),userController.google_call);



module.exports= router;
