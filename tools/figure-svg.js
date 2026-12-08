/* Writes an exam's figures.js (window.EXAM_FIGS) from the NCVEC's own SVG drawings of the pool figures:
     node tools/figure-svg.js extra <folder of E5-1.svg, E6-1.svg, ...>
   The NCVEC publishes each figure as an Illustrator SVG. A page shows several at once, inline, so each drawing is
   rewritten to stand beside the others and to follow the theme: its classes and ids are made its own, black becomes
   currentColor, the Illustrator wrapping is dropped, and coordinates are rounded to a tenth. The shapes, their
   places and the labels are untouched. A clip box around a label is dropped, since it was cut for one typeface and
   would clip another. One figure per line, so a new errata's drawing diffs as that figure. */
"use strict";
const fs=require("fs"),path=require("path");

function convert(src,name){
  const key="x"+name.toLowerCase().replace(/[^a-z0-9]/g,"");
  const box=(src.match(/viewBox="([^"]+)"/)||[])[1];
  if(!box)throw new Error(name+": no viewBox");
  /* The style block: .st0{...} rules, kept under short names of this figure's own. */
  const rules={};
  for(const m of (src.match(/<style[^>]*>([\s\S]*?)<\/style>/)||["",""])[1].matchAll(/\.(st\d+)\s*\{([^}]*)\}/g)){
    const out=[];
    for(const d of m[2].split(";").map(s=>s.trim()).filter(Boolean)){
      const [k,v]=d.split(":").map(s=>s.trim());
      if(k==="clip-path"){out.push(`clip-path:${v.replace(/#SVGID_(\d+)_/,`#${key}-$1`)}`);continue}
      if(k==="font-family"){if(/Bold/i.test(v))out.push("font-weight:700");continue}
      if(k==="letter-spacing"||k==="stroke-miterlimit"||k==="enable-background")continue;
      out.push(`${k}:${/^#0[01]0[01]0[01]$/.test(v)?"currentColor":v}`)}
    rules[m[1]]=out.join(";")}
  let body=src.replace(/<\?xml[^>]*\?>/,"").replace(/<!--[\s\S]*?-->/g,"").replace(/<style[\s\S]*?<\/style>/,"")
    .replace(/^[\s\S]*?<svg[^>]*>/,"").replace(/<\/svg>\s*$/,"");
  /* A clip box around nothing but a label: keep the label, drop the box. */
  body=body.replace(/<g>\s*<defs>\s*<rect id="SVGID_\d+_"[^>]*\/>\s*<\/defs>\s*<clipPath id="SVGID_\d+_">\s*<use[^>]*\/>\s*<\/clipPath>\s*<g class="st\d+">\s*((?:<text[^>]*>(?:[^<]|<\/?tspan[^>]*>)*<\/text>\s*)+)<\/g>\s*<\/g>/g,"$1");
  body=body.replace(/<path(?: class="[^"]*")? d="M[\d.,\s-]+"\/>/g,m=>/[A-Za-z]/.test(m.replace(/^<path(?: class="[^"]*")? d="M/,"").replace(/"\/>$/,""))?m:"");
  /* Illustrator's layer names; only the clip boxes' ids are referred to. */
  body=body.replace(/ id="(?!SVGID_)[^"]*"/g,"");
  const used=new Set();
  body=body.replace(/class="([^"]+)"/g,(m,c)=>{const cs=c.split(/\s+/).filter(k=>rules[k]);cs.forEach(k=>used.add(k));return cs.length?`class="${cs.map(k=>k.replace("st","s")).join(" ")}"`:""});
  body=body.replace(/SVGID_(\d+)_/g,`${key}-$1`).replace(/xlink:href/g,"href").replace(/\s*style="overflow:visible;"/g,"").replace(/ xml:space="preserve"/g,"");
  /* Coordinates only: a label such as 0.01 is text, outside any tag. */
  body=body.replace(/<[^>]+>/g,t=>t.replace(/-?\d+\.\d{2,}/g,n=>String(Math.round(n*10)/10)));
  body=body.replace(/transform="matrix\(1 0 0 1 (-?[\d.]+) (-?[\d.]+)\)"/g,'transform="translate($1 $2)"');
  body=body.replace(/\s+/g," ").replace(/> </g,"><").replace(/ >/g,">").replace(/ \/>/g,"/>").replace(/<g>\s*<\/g>/g,"").trim();
  const css=`.${key} *{fill:currentColor}.${key} text{font-family:Arial,Helvetica,sans-serif}`+[...used].map(k=>rules[k]?`.${key} .${k.replace("st","s")}{${rules[k]}}`:"").join("");
  return `<svg class="${key}" viewBox="${box}" role="img" aria-label="Figure ${name}"><style>${css}</style>${body}</svg>`;
}

if(require.main===module){
  const [exam,dir]=process.argv.slice(2);
  if(!exam||!dir){console.error("usage: node tools/figure-svg.js <exam> <folder of the NCVEC's figure .svg files>");process.exit(2)}
  const files=fs.readdirSync(dir).filter(f=>/\.svg$/i.test(f)).sort();
  if(!files.length){console.error(`no .svg files in ${dir}`);process.exit(1)}
  const figs=files.map(f=>{const name=path.basename(f,path.extname(f));return [name,convert(fs.readFileSync(path.join(dir,f),"utf8"),name)]});
  const out=`/* ${exam[0].toUpperCase()+exam.slice(1)}'s pool figures: the NCVEC's own drawings, rewritten by tools/figure-svg.js to follow the theme. Not edited by hand. */\nwindow.EXAM_FIGS={\n${figs.map(([k,v])=>JSON.stringify(k)+":"+JSON.stringify(v)).join(",\n")}\n};\n`;
  fs.writeFileSync(path.join(__dirname,"..",exam,"figures.js"),out);
  console.log(`${exam}/figures.js: ${figs.length} figures, ${out.length} bytes`);
}
module.exports={convert};
