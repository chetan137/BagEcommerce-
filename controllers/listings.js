const Listing =require("../models/listing.js")
const {listingSchema,reviewSchema}=require("../joi_Schema.js");

const ExpressError = require('../utils/ExpressError');
const mbxGeocoding= require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_BOX_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });
const logger = require('../utils/logger');


module.exports.index  = async(req,res)=>{
  const allList = await Listing.find({});

  res.render("listings/index.ejs" , {allList});
}

module.exports.renderNewForm=(req,res)=>{
  console.log(req.user);
 res.render("listings/new.ejs");

};

module.exports.renderNewCart=(req,res)=>{
  console.log(req.user);
 res.render("listings/cart.ejs");

};
module.exports.privacy=(req,res)=>{
  console.log(req.user);
 res.render("listings/privacy.ejs");

};
module.exports.term=(req,res)=>{
  console.log(req.user);
 res.render("listings/term.ejs");

};


module.exports.ShowListing =async(req,res,next)=>{
let {id} = req.params;
const listing = await Listing.findById(id)

 .populate({
   path:"reviews",
    populate:{
     path:"author",
    },
 })
 .populate("owner");
if(!listing){
   req.flash("error","your page not define!!");
  res.redirect("/listings");
}
if (!req.user) {
  req.flash(
    "success",
    "Oops! It seems you're not logged in yet. Please log in to continue and complete your purchase. We're here to make your experience amazing!"
  );
}

const success = req.flash('success');
res.render("listings/show.ejs", { listing,success });}

const MAX_RETRIES = 3;
const TIMEOUT = 10000;


async function fetchGeocodingData(location, retries = 0) {
    try {
        const response = await Promise.race([
            geocodingClient.forwardGeocode({
                query: location,
                limit: 1,
            }).send(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Request timed out')), TIMEOUT))
        ]);

        return response;
    } catch (err) {
        if (retries < MAX_RETRIES) {
            logger.warn(`Geocoding request failed. Retry attempt ${retries + 1}. Error: ${err.message}`);
            return fetchGeocodingData(location, retries + 1);
        } else {
            throw new ExpressError('Geocoding service timed out. Please try again later.', 408);
        }
    }
}

module.exports.createListing = async (req, res, next) => {
    try {
        // Log incoming request data
        logger.info('Creating new listing', { listing: req.body.listing, user: req.user });
        console.log('Request Body:', req.body);

        // Destructure colors and customColors from the request body
        const { colors, customColors } = req.body.listing;

        // Log the initial colors data for debugging
        console.log('Colors from request:', colors);
        console.log('Custom colors from request:', customColors);

        // Process the colors array and custom colors
        let finalColors = Array.isArray(colors) ? colors.filter(color => color !== 'custom') : [];
        if (colors && colors.includes('custom') && customColors) {
            finalColors = finalColors.concat(customColors.split(',').map(color => color.trim()));
        }

        // Log the final processed colors array
        console.log('Final Colors:', finalColors);

        // Destructure file data for image
        const { path: url, filename } = req.file;

        // Create a new listing document
        const newListing = new Listing({
            ...req.body.listing,
            owner: req.user._id,
            image: { url, filename },
            colors: finalColors, // Save the processed colors array
        });

        // Save the listing to the database
        const savedListing = await newListing.save();

          console.log('Saved Listing:', savedListing);

        req.flash('success', 'Successfully added a new listing!');
        res.redirect(`/listings/${savedListing._id}`);
    } catch (err) {
        // Log the error for debugging
        logger.error('Error creating listing', { error: err });
        console.error('Error stack trace:', err.stack);

        if (err instanceof ExpressError && err.statusCode === 408) {
            req.flash('error', err.message);
            res.redirect('back');
        } else {
            next(err);
        }
    }
};








module.exports.editListing = async (req, res) => {
    try {
        let { id } = req.params;
        const listEd = await Listing.findById(id);
        if (!listEd) {
            req.flash("error", "Your page not found!!");
            return res.redirect("/listings");
        }

        let OriginalImageUrl = listEd.image && listEd.image.url ? listEd.image.url : '';
        if (OriginalImageUrl) {
            OriginalImageUrl = OriginalImageUrl.replace("/upload", "/upload/h_200,w_250/e_blur:150");
        }

        res.render("listings/edit.ejs", { listEd, OriginalImageUrl });
    } catch (error) {
        console.error(error);
        req.flash("error", "An error occurred while loading the edit page.");
        res.redirect("/listings");
    }
};

module.exports.updateListings = async (req, res, next) => {
  try {
    if (!req.body.listing) {
      throw new ExpressError(404, "Please enter valid input for listing!!");
    }

    const { id } = req.params;

    // Process colors and customColors from the request body
    const { colors, customColors } = req.body.listing;

    // Combine predefined colors and custom colors
    let finalColors = Array.isArray(colors) ? colors.filter(color => color !== 'custom') : [];
    if (colors && colors.includes('custom') && customColors) {
      finalColors = finalColors.concat(customColors.split(',').map(color => color.trim()));
    }

    // Update the listing in the database
    const listing = await Listing.findByIdAndUpdate(
      id,
      {
        ...req.body.listing,
        colors: finalColors, // Set the updated colors
      },
      { new: true }
    );

    // Log the updated colors
    console.log('Updated Colors:', finalColors);

    // If a new file (image) is uploaded, update the image field
    if (req.file) {
      const { path: url, filename } = req.file; // Assuming req.file contains the cloudinary response
      listing.image = { url, filename };
    }

    // Save the updated listing
    await listing.save();

    // Log the updated listing for debugging
    console.log('Updated Listing:', listing);

    req.flash("success", "Listing updated!!");
    res.redirect(`/listings/${id}`);
  } catch (error) {
    console.error(error);
    if (error.http_code === 499) {
      req.flash('error', 'The request timed out. Please try again.');
    } else {
      req.flash("error", "An error occurred while updating the listing.");
    }
    res.redirect(`/listings/${id}/edit`);
  }
};

module.exports.deleteListings=async(req,res)=>{
  let {id} = req.params;
  let deletelist =  await Listing.findByIdAndDelete(id);
  console.log(deletelist);
  req.flash("error","you just DELETE listing!!");
  res.redirect("/listings");
};
