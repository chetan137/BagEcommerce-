const User= require("../models/user.js");
const asyncHandler = require('express-async-handler');
const crypto = require('crypto');
const passport = require('passport');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASSWORD,
  },
});


module.exports.signup_render =(req,res)=>{
res.render("users/signup.ejs");

};

module.exports.signup =async(req,res)=>{
  const {username,email,password} = req.body;
    if (!username || !email) {
    req.flash('error', 'Username and Email are required.');
    return res.redirect('/signup');
  }

try{
    const newUser = new User({username,email});
    const regiUser = await User.register(newUser,password);
    console.log(regiUser);
    req.login(regiUser,(err)=>{
        if(err){
            return next(err);
        }
       req.flash("success","Wellcome to KAJWA :)")

      res.redirect("/listings");
    })
}catch(e){
    req.flash("error",e.message);
    res.redirect("/signup")

}

};

module.exports.login_render =(req,res)=>{
res.render("users/login.ejs");
};

module.exports.login=async(req,res)=>{
       const {email,username,role} =  req.body;
  const name = await User.findOne({ email });
    if(email ==="chetanshende137@gmail.com"){
        req.flash("success"," ** Hii Chetan (Admin)  Welcome sir ... into KAJWA :) ")
        }
     else {
        req.flash("success",`WelcomeBack @ ${name.username} ** Into KAJWA.. :) `)
        }

let redirectUrl = res.locals.redirectUrl || "/listings";

res.redirect(redirectUrl);

};

module.exports.logout=(req,res,next)=>{
    req.logout((err)=>{
        if(err){
            return next(err);

        }
        req.flash("success","You are LOGOUT now!");
        res.redirect("/listings");
    });
};



  module.exports.subadmin_render= async(req, res) => {
    try {
        const adminCount = await User.countDocuments({ role: 'admin' });

       const {user} = req.body;

        if (adminCount === 1 ) {
            res.render("users/subadmin.ejs");
        } else {
             req.flash('error', 'admin account already exists. Only one admin is allowed.........Call to Chetan');
            res.redirect('/listings');


        }
    } catch (error) {
        console.error(error);
        res.status(500).send('Error rendering add subadmin form');
    }
  };


  module.exports.subadmin_submit=async (req, res) => {
    try {
        const adminCount = await User.countDocuments({ role: 'admin' });


        if (adminCount === 0) {

            const { username, email, password } = req.body;


            const admin = new User({ username, email,  role: 'admin' });


             const regiUse = await User.register(admin, password);
             console.log(regiUse);
            req.flash("success", "Welcome to Admin Into KAJWA :) ");
            req.login(admin, (err) => {
                if (err){
                     return next(err); }
                return res.redirect('/listings');
            });

        } else {


            const { username, email, password } = req.body.User;

              const name = await User.findOne({ email });




            const subadmin = new User({ username, email, password, role: 'subadmin' });
            const subadmin2 =  await User.register(subadmin, password);
            console.log(subadmin2);
            console.log(subadmin);
            req.flash("success",`Just add ${req.email} SUB-Admin Into KAJWA :) `)

            req.login(subadmin, (err) => {
                if (err){
                     return next(err); }

               req.flash("success",`WelcomeBack ${email.username} Into KAJWA :) `)

                return res.redirect('/listings');
            });

        }

         }
         catch (error) {
        console.error(error);
        res.status(500).send('Error adding subadmin');
    }
  };

  module.exports.manage_user= async(req, res) => {
    try {
        let query = {};
        const role = req.query.role;
        const username = req.query.username;


        if (role) query.role = role;
        if (username) query.username = { $regex: username, $options: 'i' };

        const users = await User.find(query);
        res.render('users/userManage.ejs', { users });
    } catch (error) {
        console.error(error);
        req.flash("error", "Something went wrong");
        res.redirect('/');
    }
};

module.exports.delete_user=async (req, res) => {
    try {
        const userId = req.params.userId;
        await User.findByIdAndDelete(userId);
        req.flash("success", "User account deleted successfully");
        res.redirect('/');
    } catch (error) {
        console.error(error);
        req.flash("error", "Failed to delete user account");
        res.redirect('/');
    }
};
 module.exports.edit_user_render =async (req, res) => {
    try {
        const userId = req.params.userId;
        const user = await User.findById(userId);
        if (!user) {
            req.flash("error", "User not found");
            return res.redirect('/');
        }
        res.render('users/edituser.ejs', { user });
    } catch (error) {
        console.error(error);
        req.flash("error", "Something went wrong");
            return res.redirect('/');
    }
};
  module.exports.edit_user_submit=async (req, res) => {
    try {
        const userId = req.params.userId;
        const { username, email, role, password } = req.body;

        let updateData = { username, email, role };


        if (password) {
            updateData.password = password;
        }

        await User.findByIdAndUpdate(userId, updateData);
        req.flash("success", "User details updated successfully");
        res.redirect('/');
    } catch (error) {
        console.error(error);
        req.flash("error", "Failed to update user details");
        res.redirect('/');
    }
};

 module.exports.forget_user=(req, res) => {
  res.render('users/forgot.ejs');
};

module.exports.forget_P_user = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      req.flash('error', 'No account with that email address exists.');
      return res.redirect('/forgot');
    }

    const token = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000;
    await user.save();

    const mailOptions = {
      to: user.email,
      from: process.env.EMAIL,
      subject: 'Password Reset',
      text: `You are receiving this because you (or someone else) have requested the reset of the password for your account.\n\n
        Please click on the following link, or paste this into your browser to complete the process:\n\n
        http://${req.headers.host}/reset/${token}\n\n
        If you did not request this, please ignore this email and your password will remain unchanged.\n`
    };

    await transporter.sendMail(mailOptions);

    req.flash('success', 'An e-mail has been sent to ' + user.email + ' with further instructions.');
    res.redirect('/forgot');
  } catch (error) {
    console.error('Error resetting password:', error);
    req.flash('error', 'An error occurred while resetting your password. Please try again later.');
    res.redirect('/forgot');
  }
};


 module.exports.reset=async(req, res) => {
  const user = await User.findOne({
    resetPasswordToken: req.params.token,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) {
    req.flash('error', 'Password reset token is invalid or has expired.');
    return res.redirect('/forgot');
  }

  res.render('users/reset', { token: req.params.token });
};

module.exports.reset_P =async (req, res) => {
  const user = await User.findOne({
    resetPasswordToken: req.params.token,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) {
    req.flash('error', 'Password reset token is invalid or has expired.');
    return res.redirect('back');
  }

  if (req.body.password === req.body.confirm) {
    user.setPassword(req.body.password, async (err) => {
      if (err) {
        req.flash('error', 'Something went wrong.');
        return res.redirect('back');
      }
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      req.login(user, (err) => {
        if (err) {
          req.flash('error', 'Something went wrong.');
          return res.redirect('back');
        }
        req.flash('success', 'Success! Your password has been changed.');
        res.redirect('/listings');
      });
    });
  } else {
    req.flash('error', 'Passwords do not match.');
    res.redirect('back');
  }
};

module.exports.google = passport.authenticate('google', { scope: ['profile', 'email'] });
module.exports.google_call= async(req, res) => {
    req.flash('success', `Welcome ${req.user.username} into KAJWA :)`);
    res.redirect('/listings');
  };
