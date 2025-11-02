
const Listing =require("./models/listing");
const Review =require("./models/review");
const User = require("./models/user");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema,reviewSchema}=require("./joi_Schema.js");
const Joi = require("joi");



module.exports.isAdmin = (req, res, next) => {

    if (req.isAuthenticated() && req.user.role === 'admin') {

        return next();
    } else {

        req.flash("error", "You need to be an admin to access this page");
        res.redirect("/login");
    }
};





module.exports.isLoggedIn =(req,res,next)=>{


    if(!req.isAuthenticated()){
       req.session.redirectUrl =req.originalUrl;
       if (!req.user) {
   req.flash("error", "Oops! It seems you're not logged in yet. Please log in to continue and complete your purchase.");
}


        return res.redirect("/login");

    }
    next();
};
module.exports.saveRedirectUrl =(req,res,next)=>{
    if(req.session.redirectUrl){
        res.locals.redirectUrl =req.session.redirectUrl;
    }
    next();
}

module.exports.isOwner =async(req,res,next)=>{
    let {id} = req.params;
    let listing = await Listing.findById(id);
if(!listing.owner.equals(res.locals.currUser._id)){
  req.flash("error" ,"you are not OWNER, You Dont Have to Permission For Edit");
  return res.redirect(`/listings/${id}`);
}
next();

}




module.exports.validateListing = (req, res, next) => {
    const listingSchema = Joi.object({
        listing: Joi.object({
            title: Joi.string().required(),
            description: Joi.string().optional(),
            price: Joi.number().required(),
             colors: Joi.array()
                .items(Joi.string().valid('Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 'custom'))
                .required(),
            customColors: Joi.when('colors', {
                is: Joi.array().items(Joi.string().valid('custom')).min(1),
                then: Joi.string().required().label('Custom Colors'),
                otherwise: Joi.forbidden(), 
            }),
            country: Joi.string().required(),
             category: Joi.string().required().min(1).messages({
                'string.base': 'Category must be a string',
                'string.empty': 'Category is not allowed to be empty',
            }),
            sku: Joi.string().required(),
            stock: Joi.number().required(),
        }).required(),
    });

    const { error } = listingSchema.validate(req.body);
    if (error) {
        const errMsg = error.details.map(el => el.message).join(',');
        throw new ExpressError(errMsg, 400);
    } else {
        next();
    }
};


module.exports.validateReview =(req,res,next)=>{
  let{error} = reviewSchema.validate(req.body);
  if(error){
    let errMsg =error.details.map((el)=>el.message).join(",");
    throw new ExpressError(404,errMsg);
  }else{
    next();
  }
}


module.exports.isReviweAuthor =async(req,res,next)=>{
    let {id,idReview} = req.params;
    let review= await Review.findById(idReview);
if(!review.author.equals(res.locals.currUser._id)){
  req.flash("error" ,"You are not Authore of this review, You Dont Have to Permission For Delete");
  return res.redirect(`/listings/${id}`);
}
next();

};
