import { test } from "node:test";
import assert from "node:assert/strict";
import { priceReview } from "./price-sync";
import { eventGroups, externalLink, pictureKey, sectionIssue } from "./section-options";
import { initialForm, localChanges, newRevision } from "./business-form";
import { previewWorks, validWork } from "./sector-portfolio";
import { requestHistory } from "./business-requests-api";
import { emptyWorkspace, recordedSale, report } from "./owner-workspace";
import { searchSnippet } from "./business-discovery";

test("20/37 gallery references survive reordering and never supply their own URLs", () => {
  const file = new File(["test"], "item.jpg");
  const key = pictureKey({id:"1",name:file.name,file,url:"blob:a"});
  assert.equal(pictureKey({id:"2",name:file.name,file,url:"blob:b"}),key);
  const work = {title:"Görüş",client:"Şirkət",description:"Təlim",duration:"",result:"",image:key,consent:true};
  assert.equal(validWork({...work,consent:false}),false);
  const base = {projects:[],clients:[]};
  assert.equal(previewWorks(base,[work],new Map([[key,"blob:b"]])).projects[0].image,"blob:b");
  assert.equal(previewWorks(base,[{...work,image:"https://example.org"}]).projects[0].image,undefined);
});

test("21/38 videos use known providers and partner links require HTTPS", () => {
  assert.equal(externalLink("https://youtu.be/abcdefghijk?x=1",true),"https://www.youtube.com/watch?v=abcdefghijk");
  assert.equal(externalLink("https://vimeo.com/12345",true),"https://vimeo.com/12345");
  for (const url of ["https://youtube.com.example.org/watch?v=abcdefghijk","https://u@youtube.com/watch?v=abcdefghijk","https://vimeo.com/edit"]) {
    assert.equal(externalLink(url,true),undefined);
  }
  assert.equal(externalLink("javascript:void(0)"),undefined);
  assert.ok(sectionIssue("partners",{title:"A",detail:"B",note:"",consent:false}));
});

test("26/36/43/55 changing one block does not freeze a stale copy of the others", () => {
  const edit = newRevision({ id:5,status:"active",recommended:false,level:"business",title:"A" },"demo",{hidden:[],order:[]});
  const form = initialForm(edit);
  const branch = {title:"Ofis",detail:"Bakı",note:"",phone:"0500000000"};
  form.blocks.branches.push(branch);
  const {draft} = localChanges(form,initialForm(edit));
  assert.deepEqual(Object.keys(draft.blocks!),["branches"]);
  assert.deepEqual(initialForm({...edit,draft}).blocks.branches,[branch]);
  assert.ok(sectionIssue("branches",{...branch,phone:"not a phone"}));
  assert.equal(sectionIssue("branches",branch),undefined);
});

test("40 event end boundaries are inclusive for the archive in Baku", () => {
  const event = {title:"Dərs",detail:"2027-02-01T10:00",note:"",end:"2027-02-01T12:00"};
  const at = Date.parse("2027-02-01T08:00:00Z");
  assert.equal(eventGroups([event],at-1)[0].rows.length,1);
  assert.equal(eventGroups([event],at)[1].rows.length,1);
  assert.ok(sectionIssue("events",{...event,end:event.detail}));
  assert.ok(sectionIssue("events",{...event,detail:"2027-02-30T10:00"}));
});

test("32–34 read separate incoming requests only in the selected business thread", async t => {
  const records = [
    {id:7,owner:false,message:"Qiymət sorğusu\nKurs"},
    {id:7,owner:false,message:"Qiymət sorğusu\nKurs"},
    {id:6,owner:true,message:"Qiymət sorğusu\nCavab"},
    {id:5,owner:false,meta_id:98,message:"Qiymət sorğusu\nBaşqa"},
    {id:4,owner:false,message:"Geri zəng\n12:30"},
    {id:3,owner:false,message:"Salam"}
  ];
  let calls = 0;
  t.mock.method(globalThis,"fetch", async (path: string) => {
    if (path.endsWith("/discussions/11")) return Response.json({data:{id:11,type:"business",business:{id:20}}});
    calls++;
    return Response.json({data:{data:records,last_page:2,current_page:1}});
  });
  const signal = new AbortController().signal;
  await assert.rejects(requestHistory(19,11,1,signal));
  assert.equal(calls,0);
  const result = await requestHistory(20,11,1,signal);
  assert.deepEqual(result.items.map(item=>item.id),[7,4]);
  assert.equal(result.more,true);
});

test("65 blank overrides fall back to readable text", () => {
  assert.equal(searchSnippet({name:"A",slogan:"",about:"<p>Bir</p>  iki",searchTitle:"",searchDescription:""}).description,"Bir iki");
});

test("67 overlapping pages do not duplicate a campaign sale", () => {
  const row = {id:10,version:2,kind:"price" as const,person:"A",text:"B",answered:true};
  const work = recordedSale(emptyWorkspace(),row,{stage:"won",source:"x",amount:350,at:100,note:""});
  const result = report(work,[row,row],{name:"x",cost:100,visits:3});
  assert.deepEqual([result.leads,result.sales,result.revenue],[1,1,350]);
});

test("70 reject repeated, unknown, reserved, renamed and invalid prices before applying", () => {
  const items = [{sku:"A",title:"Alma",price:100,stock:3}];
  const row = {line:2,cells:["A","Alma","1,23","5"]};
  const preview = priceReview([row],items,new Set());
  assert.deepEqual([preview[0].before,preview[0].price,preview[0].issue],[100,123,""]);
  assert.ok(priceReview([row,row],items,new Set()).every(item=>item.issue));
  assert.ok(priceReview([row],items,new Set(["A"]))[0].issue);
  for (const cells of [["A","Armud","2","0"],["X","Alma","2","0"],["A","Alma","0","0"]]) {
    assert.ok(priceReview([{line:2,cells}],items,new Set())[0].issue);
  }
});
