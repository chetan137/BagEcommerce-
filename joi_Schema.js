const Joi = require('joi');


module.exports.listingSchema =Joi.object({
    listing:Joi.object({
        title:Joi.string().required(),
        description:Joi.string().required(),
        color: Joi.string()
            .valid('Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 'custom')
            .required(),
        customColor: Joi.when('color', {
            is: 'custom',
            then: Joi.string().required().label('Custom Color'),
            otherwise: Joi.forbidden(),  }),
        country:Joi.string().required(),
        price:Joi.number().required(),
        image:Joi.string().allow("",null),
        category: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).required(),
        sku: Joi.string().required(),
        stock: Joi.number().required(),



    }).required(),
});

module.exports.reviewSchema = Joi.object({
    review:Joi.object({
        rating:Joi.number().required().min(1).max(5),
        comment:Joi.string().required(),
    }).required(),
});
