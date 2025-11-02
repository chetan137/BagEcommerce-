
const checkoutController =require("../controllers/checkout.js");


const express = require('express');
const router = express.Router();
const Order = require('../models/order');
const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");

// Checkout page
router.get('/',isLoggedIn,(checkoutController.Checkout));
router.post('/',isLoggedIn,(checkoutController.Checkout_P));


 module.exports = router;
