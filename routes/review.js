const express = require("express");
const router = express.Router({mergeParams:true});
const wrapasync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const flash =require("connect-flash");
const Review =require("../models/review.js");
const Listing =require("../models/listing.js");
const {validateReview,isLoggedIn,isReviweAuthor} =require("../middleware.js")

const reviewsController =require("../controllers/reviews.js");


router.post("/",isLoggedIn,validateReview,wrapasync( reviewsController.createReview));

router.delete("/:idReview",isLoggedIn,isReviweAuthor,wrapasync(reviewsController.distroyReviews));

 module.exports = router;
