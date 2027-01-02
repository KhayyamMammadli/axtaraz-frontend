import assert from "node:assert/strict";
import test from "node:test";
import { getListingResults } from "@/features/search/listing-results";
import { searchPublicInventory } from "@/features/search/public-search";
import { getEditableListing, type ListingFieldOption } from "./edit-api";
import { editorSelectedIndex, salaryPreview, supportedEditorFields } from "./listing-editor-fields";
import { listingPriceAmount } from "./listing-facts";
import { toListings } from "./api";

const jobs = [
  {price:0, salary_negotiable:true},
  {price:"  "},
  {price:"20", salary_period:"daily"},
  {price:"50", salary_period:"hourly"},
  {price:"0", salary_negotiable:false},
  {price:"0", params:{salary_negotiable:true}},
].map((job,index) => ({
  ...job, title:"Operator", image:"", category_id:165, id:index+1, id_slug:"job-" + index, ad_type:"offer",
}));

test("F171 numeric filters distinguish a declared zero from negotiated, absent or empty salaries", async () => {
  const cards = await toListings(jobs, {countOnly:true});
  assert.deepEqual(cards.map(item => item.priceAmount),[undefined,undefined,20,50,0,undefined]);
  assert.deepEqual(cards.map(item => item.price),["Razılaşma yolu ilə","","20 ₼ · Günlük","50 ₼ · Saatlıq","0 ₼","Razılaşma yolu ilə"]);
  assert.equal(listingPriceAmount({...jobs[0],category_id:65}),0);
  assert.equal(listingPriceAmount({...jobs[2],ad_type:"lost"}),undefined);
});

test("F171 public keyword search excludes negotiated pay from ranges and sorts unknowns last both ways", async t => {
  t.mock.method(globalThis,"fetch",async () => Response.json({success:true,data:jobs,meta:{total:jobs.length,last_page:1}}));
  const search = async (sortBy:"cheap"|"expensive", priceTo?: string) =>
    (await searchPublicInventory("Operator",{sortBy,priceTo}))?.map(item => item.id);
  assert.deepEqual(await search("cheap"),[5,3,4,1,2,6]);
  assert.deepEqual(await search("expensive"),[4,3,5,1,2,6]);
  assert.deepEqual(await search("cheap","20"),[5,3]);
  assert.deepEqual(await search("cheap","0"),[5]);
});

test("F171 job preview count and listing results agree on maximum pay with no other filters", async t => {
  t.mock.method(globalThis,"fetch",async () => Response.json({success:true,data:jobs,meta:{total:jobs.length,last_page:1}}));
  const filters = {categoryId:"165",priceTo:"20",sortBy:"cheap" as const};
  const results = await getListingResults("",filters,[]);
  const count = await getListingResults("",filters,[],{countOnly:true});
  assert.deepEqual(results.items.map(item => item.id),["5","3"]);
  assert.equal(results.count,2);
  assert.equal(count.count,results.count);
});

test("F171 period selection resolves code, localized label and existing option index", () => {
  const period: ListingFieldOption = { id:20,code:"salary_period",type:"select",title:"Maaş dövrü",min:null,max:null,
    placeholder:null,required:false,options:[{index:"110",value:"Günlük",disabled:false}] };
  for (const raw of ["110","Günlük","daily"]) assert.equal(editorSelectedIndex("165",period,raw),"110");
  assert.equal(editorSelectedIndex("165",period,"unknown"),"");
  assert.deepEqual(supportedEditorFields("165",[period,{...period,code:"salary_negotiable",id:21}]),[period]);
});

test("F171 editing a negotiated offer preserves the empty amount and previews its saved period", async t => {
  t.mock.method(globalThis,"fetch",async () => Response.json({success:true,id:31,category_id:165,
    salary_period:"monthly",salary_negotiable:true,params:{title:"Operator",city_id:1,price:0}}));
  const editable = await getEditableListing("31","test");
  assert.equal(editable?.price,null);
  assert.equal(editable?.salaryNegotiable,true);
  assert.equal(editable?.salaryPeriod,"monthly");
  assert.equal(salaryPreview("", "Aylıq",true),"Razılaşma yolu ilə · Aylıq");
  assert.equal(salaryPreview("1250", "Aylıq", false), "1.250 ₼ · Aylıq");
  assert.equal(salaryPreview("700", "Aylıq",true),"700 ₼ · Aylıq");
  assert.equal(salaryPreview("", undefined,false),"—");
});
