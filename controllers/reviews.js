
const {listingSchema,reviewSchema}=require("../joi_Schema.js");

const Review =require("../models/review.js");
const Listing =require("../models/listing.js");


module.exports.createReview=async(req,res)=>{
   let listing = await Listing.findById(req.params.id);
   let  newReview = new Review(req.body.review);
   newReview.author =req.user._id;
   console.log(newReview);
   listing.reviews.push(newReview);

   await newReview.save();
   await listing.save();

   console.log("new reviews saved");
   req.flash("succses","new-review added now!")

    res.redirect(`/listings/${listing._id}`);

};

module.exports.distroyReviews =async(req,res)=>{

   let{ id, idReview} = req.params;

  await Listing.findByIdAndUpdate(id,{$pull:{review:idReview}});
   await Review.findByIdAndDelete(idReview);
   req.flash("error","Review Deleted!!");
   res.redirect(`/listings/${id}`)

}
