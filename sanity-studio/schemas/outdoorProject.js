import { defineField, defineType } from "sanity";

export const outdoorProject = defineType({
  name: "outdoorProject", title: "Outdoor recent work", type: "document",
  fields: [
    defineField({name:"title",type:"string",validation:r=>r.required()}),
    defineField({name:"slug",type:"slug",options:{source:"title"},validation:r=>r.required()}),
    defineField({name:"product",title:"Bottle model",type:"reference",to:[{type:"outdoorProduct"}],options:{filter:"isActive == true && hidden != true"},validation:r=>r.required()}),
    defineField({name:"photo",type:"image",fields:[defineField({name:"alt",title:"Photo description",type:"string",validation:r=>r.required()})],validation:r=>r.required()}),
    defineField({name:"context",title:"Category or location",type:"string"}),
    defineField({name:"description",type:"text",rows:2}),
    defineField({name:"sourceUrl",title:"Verified brand website",type:"url",validation:r=>r.uri({scheme:["https"]})}),
    defineField({name:"order",title:"Display order",type:"number",validation:r=>r.required().integer().min(0)}),
  ],
  orderings:[{title:"Display order",name:"displayOrder",by:[{field:"order",direction:"asc"}]}],
  preview:{select:{title:"title",subtitle:"product.modelCode",media:"photo"}},
});
