import { defineType, defineField } from "sanity";
import { coffeeProduct } from "./coffeeProduct";
// Separate document type: outdoor products must never enter the coffee query.
export const outdoorProduct = defineType({
  ...coffeeProduct, name: "outdoorProduct", title: "Outdoor Drinkware",
  fields: [
    ...coffeeProduct.fields.map(field => field.name === "isActive" ? { ...field, initialValue: false } : field.name === "colorOptions" ? defineField({name:"colorOptions",title:"Colour image mapping",type:"array",of:[{type:"object",fields:[{name:"id",type:"string"},{name:"label",type:"string"},{name:"lidId",title:"Lid style ID",type:"string"},{name:"overview",title:"This image shows the colour chart",type:"boolean"},{name:"image",title:"Colour image",type:"image",options:{hotspot:true}},{name:"imageUrl",title:"Legacy image URL",type:"url"}]}]}) : field.name === "galleryImages" ? defineField({name:"galleryImages",type:"array",of:[{type:"object",fields:[{name:"image",type:"image",options:{hotspot:true}},{name:"alt",type:"string"},{name:"imageUrl",title:"Legacy image URL",type:"url"}]}]}) : field),
    defineField({name:"lidOptions",title:"Lid styles (first is the default)",type:"array",of:[{type:"object",fields:[{name:"id",type:"string"},{name:"label",type:"string"}]}]}),
    defineField({name:"mainImage",title:"Main product image",type:"image",options:{hotspot:true}}),
    defineField({name:"priceReferenceQuantity",title:"Order quantity used for displayed unit prices",type:"number",validation:rule=>rule.integer().positive()}),
    defineField({name:"videoPosterImage",title:"Video poster image",type:"image",options:{hotspot:true}}),
    defineField({name:"hidden",title:"Hidden from catalog",type:"boolean",initialValue:true}),
    defineField({ name: "sourcePublishedId", title: "Original product ID", type: "string", readOnly: true }),
    defineField({ name: "sourceUpdatedAt", title: "Source version date", type: "datetime", readOnly: true, hidden: true }),
  ].filter((field, index, all) => all.findIndex(f => f.name === field.name) === index),
});
