const express = require("express");
const router = express.Router();
const {listingSchema,reviewSchema}=require("../joi_Schema.js");
const wrapasync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const Listing =require("../models/listing.js");
const flash =require("connect-flash");

const multer = require("multer");
const {storage }=require("../cloudCONFIG.js");
const upload = multer({storage});

const  {isOwner,validateListing,isLoggedIn} = require("../middleware.js");

const listingController =require("../controllers/listings.js");


router.route("/")
.get(wrapasync(listingController.index))
.post(isLoggedIn,

upload.single('listing[image]'),
validateListing,
wrapasync(listingController.createListing)


);




router.get("/cart",isLoggedIn ,listingController.renderNewCart);

router.get("/new",isLoggedIn,listingController.renderNewForm);
router.get("/privacy",listingController.privacy);
router.get("/term",listingController.term);



router.route("/:id")
.get(wrapasync(listingController.ShowListing))
.put(
isLoggedIn,
isOwner,
upload.single('listing[image]'),
validateListing
,wrapasync(listingController.updateListings))
.delete(isLoggedIn,wrapasync(listingController.deleteListings));





router.get("/:id/edit",isLoggedIn,wrapasync(listingController.editListing));



module.exports =router;
