
if(process.env.NODE_ENV !="production"){
  require("dotenv").config();

}
require('dotenv').config();
const express = require("express");
const csrf = require('csurf');
const app=express();
const fs = require('fs');
const mongoose = require("mongoose");
const Listing =require("./models/listing.js");
const path =require("path");
const methodOverride =require("method-override");
const ejsMate = require("ejs-mate");
const wrapasync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema,reviewSchema}=require("./joi_Schema.js");
const Review =require("./models/review.js");

const listings = require("./routes/listing.js")
const reviews = require("./routes/review.js");
const RouteUser = require("./routes/user.js");

const cartRoutes = require('./routes/cart');
const checkoutRoutes = require('./routes/checkout');
const orderRoutes = require('./routes/orders');
const payRoutes = require('./routes/pay');
const payRoute = require('./routes/payCharge');


const authGoogleRoutes = require('./routes/authGoogleRoutes');

const session = require("express-session");
const MongoStore = require('connect-mongo');

const flash = require("connect-flash");
const passport = require("passport");
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const LocalStrategy =require("passport-local");
const User = require("./models/user.js");
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const bodyParser = require('body-parser');
const mongo_url = 'mongodb://127.0.0.1:27017/KAJWA';
const Atlas_db_url =process.env.ATLASDB_URL;

const connectionString = 'mongodb+srv://chetan137:0Kk6VsVcmt4MZLcx@cluster0.nxuyrdm.mongodb.net/mydatabase?retryWrites=true&w=majority';

main().then(()=>{
    console.log('MongoDB connected...');
}).catch((err)=>{
   console.log(`MongoDB connection error: ${err}`);
   process.exit(1);

});

async function main() {
  await mongoose.connect(Atlas_db_url , { useNewUrlParser: true, useUnifiedTopology: true } );
}

app.use((req, res, next) => {
  if (req.url === '/favicon.ico') {
    res.status(204).end();
  } else {
    next();
  }
});


const invoiceDir = path.join(__dirname, '../invoices');
if (!fs.existsSync(invoiceDir)) {
    fs.mkdirSync(invoiceDir, { recursive: true });
}


app.use(express.static('public'));


app.set("view engine","ejs");
app.set("views",path.join(__dirname, "views"));
app.use(express.urlencoded({extended :true}))
app.use(methodOverride("_method"));
app.engine('ejs',ejsMate);
app.use(express.static(path.join(__dirname,"/public")))
app.use(express.json());
app.use(bodyParser.json());
const store =  MongoStore.create({
    mongoUrl:Atlas_db_url,
    crypto:{
        secret:process.env.SECRET,

    },
    touchAfter:24*3600,
});


store.on("error",()=>{
  console.log("ERROR IN MONGO SESSION",err);
})

const sessionOptions = {

  secret:process.env.SECRET,
  resave: false,
  saveUninitialized :false,
  cookie:{
    expires:Date.now()+7*24*60*60*1000,
    maxAge:7*24*60*60*1000,
    httpOnly:true,
  },
};



app.use(session(sessionOptions));
app.use(flash());


app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy({
  usernameField: 'email',
  passwordField: 'password'
}, async (email, password, done) => {
  try {
    const user = await User.findOne({ email });

    if (!user) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }

    user.authenticate(password, (err, user, options) => {
      if (err) {
        return done(err);
      }
      if (!user) {
        return done(null, false, { message: options.message });
      }
      return done(null, user);
    });
  } catch (err) {
    return done(err);
  }
}));






passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/auth/google/callback"
},
  async (token, tokenSecret, profile, done) => {
    try {
      let user = await User.findOne({ googleId: profile.id });

      if (!user) {
        user = new User({
          username: profile.displayName,
          email: profile.emails[0].value,
          googleId: profile.id,
        });
        await user.save();
      }

      return done(null, user);
    } catch (err) {
      return done(err, null);
    }
  }
));





passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});


app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  res.locals.User2 = req.body;
  next();
});




const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASSWORD,
  },
});


app.use("/listings",listings);
app.use("/listings/:id/reviews",reviews);
app.use("/",RouteUser);
app.use('/',authGoogleRoutes);


app.use('/cart', cartRoutes);
app.use('/checkout', checkoutRoutes);
app.use('/orders',  orderRoutes);
app.use('/pay', payRoutes);
app.use('/payCharge',payRoute);









  app.use((req,res,next)=>{
    res.locals.success= req.flash("success");

    res.locals.error =req.flash("error");
    next();


  });

app.use((err, req, res, next) => {
  console.error(err);
  req.flash('error', 'Something went wrong.');
  res.redirect('back');
});




app.all("*",(req,res,next)=>{
  next(new ExpressError(404,"PageNot Found!"))
})

app.use( (err,req,res,next)=>{

  let{statusCod =505,message="SomeThing went Wrong!"}=err;
  res.status(statusCod).render("error.ejs",{message});

});


 const server = app.listen(8080,()=>{
    server.setTimeout(30000);



  console.log("listing at port 8080");
});
