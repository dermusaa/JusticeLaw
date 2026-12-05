import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Preview mode provides clearly fictional public content without a database.
const preview = process.env.JUSTICELAW_PREVIEW === "1";
const areas = ["Corporate Law", "Family Law", "Real Estate", "Civil Litigation"];
const lawyers = [
  {slug:"alex-morgan",title:"Senior Counsel",yearsExperience:14,bio:"Fictional sample profile for interface preview only.",user:{firstName:"Alex",lastName:"Morgan"},practiceAreas:[{slug:"corporate-law",name:areas[0]}]},
  {slug:"jordan-lee",title:"Associate Counsel",yearsExperience:9,bio:"Fictional sample profile for interface preview only.",user:{firstName:"Jordan",lastName:"Lee"},practiceAreas:[{slug:"family-law",name:areas[1]}]}
];
const articles = [
  {id:1,slug:"understanding-contracts",category:"Business",title:"Understanding Commercial Contracts",excerpt:"A sample introduction to common contract terms.",body:"This is fictional demonstration content.\nIt is not legal advice."},
  {id:2,slug:"planning-consultation",category:"Guidance",title:"Preparing for a Legal Consultation",excerpt:"Questions to consider before meeting a lawyer.",body:"This is fictional demonstration content.\nIt is not legal advice."}
];
function previewApi() {
  return {name:"justicelaw-preview-api",configureServer(server){
    server.middlewares.use("/api",(req,res,next)=>{
      if (!preview) return next();
      const url = decodeURIComponent((req.url||"").split("?")[0]);
      const send=(status,body)=>{res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(body));};
      if (req.method!=="GET") return send(503,{error:"Preview only: forms, login, and database changes are disabled. Nothing was submitted."});
      if (url==="/auth/me") return send(401,{error:"Not signed in. Preview mode has no accounts."});
      if (url==="/lawyers") return send(200,lawyers);
      if (url.startsWith("/lawyers/")) {const x=lawyers.find(l=>l.slug===url.slice(9));return send(x?200:404,x||{error:"Not found"});}
      if (url==="/articles") return send(200,articles);
      if (url.startsWith("/articles/")) {const x=articles.find(a=>a.slug===url.slice(10));return send(x?200:404,x||{error:"Not found"});}
      if (url==="/testimonials") return send(200,[]); // No invented client endorsements
      if (url==="/practice-areas") return send(200,areas.map((name,i)=>({id:i+1,name,slug:name.toLowerCase().replaceAll(" ","-")})));
      return send(503,{error:"This feature requires the real backend and database."});
    });
  }};
}
export default defineConfig({
  plugins:[react(),previewApi()],
  server:{port:5173,proxy:preview?{}:{"/api":"http://localhost:4000"}}
});
