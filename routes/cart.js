const express = require('express');
const router = express.Router();
const Cart = require('../models/cart');
const Listing = require("../models/listing.js");

const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");
const cartController =require("../controllers/cart.js");


router.get('/',isLoggedIn,(cartController.viewCart));
router.post('/add1',isLoggedIn,(cartController.addCart1));

router.post('/add',isLoggedIn,(cartController.addCart));
router.post('/remove',isLoggedIn,(cartController.cart_D));
router.post('/update', isLoggedIn, (cartController.updateCartItemQuantity));
router.post('/updatecolor',isLoggedIn,(cartController.updatecolor));

 module.exports = router;
