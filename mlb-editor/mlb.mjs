// The publishing side of the lecturer editor. From RM1 (rm1-editor/site2.mjs).
//
//   node mlb-editor/mlb.mjs mark RAW OUT   called by _design/redesign.js: finds the editable
//                                          passages in the pages Quarto made (RAW), and writes
//                                          marked copies and field lists to OUT
//   MLB_DRAFT='{...}' node mlb-editor/mlb.mjs   applies one draft and rebuilds its page and PDF
//                                          (called by .github/workflows/publish-edits.yml)
//
// Each published page carries the position of its passages in the .qmd files and a
// fingerprint of those files, so a draft is applied only to the source it was written for.
//
// No R code runs. The results of the code are saved in _freeze/, together with the text
// around them. Each edit is made in the .qmd file and in the saved text, and Quarto then
// builds the page from there. So an edit can't change a result, and GitHub doesn't need R,
// torch or TabPFN. A passage that can't be found in the saved text can't be edited.
import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync,cpSync,copyFileSync,mkdtempSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,dirname,relative} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {identify,revise} from './fields.mjs'
const read=p=>readFileSync(p,'utf8')
const hash=s=>createHash('sha256').update(s).digest('hex')
const HOME='home'

function sourcesOf(root,id,slug){
  const folder=id===HOME?'':'modules/'+id+'/'
  const wrapper=folder+slug+'.qmd',src=slug==='index'?wrapper:folder+'_'+slug+'.qmd'
  if(!existsSync(join(root,src)))return null
  return {src,files:Object.fromEntries([...new Set([wrapper,src])].map(f=>[f,read(join(root,f))]))}
}
const fingerprint=files=>hash(JSON.stringify(Object.entries(files)))

/** the paragraphs of an edited passage */
export function parts(value){
  if(typeof value!=='string'||value.length>5000)throw Error('Invalid draft text')
  return value.split(/\n[ \t]*\n(?:[ \t]*\n)*/).map(p=>p.trim())
}

// ---- the saved results -------------------------------------------------------
/** the saved results that include the text of a .qmd file: its page, and the module's page and PDF */
function savedFiles(root,file){
  const m=file.match(/^(modules\/[\w-]+)\/_?([\w-]+)\.qmd$/)
  if(!m)return []                                        // the home page has no R code
  const at=(page,kind)=>'_freeze/'+m[1]+'/'+page+'/execute-results/'+kind+'.json'
  return [...new Set([at(m[2],'html'),at('index','html'),at('index','typ')])].filter(f=>existsSync(join(root,f)))
}
const plain=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const inlineR=/`r [^`]+`/
const all=(text,re,from=0)=>[...text.matchAll(re)].map(m=>({start:from+m.index+m[1].length,end:from+m.index+m[0].length,m}))
/** the question that a quick-check passage belongs to */
function question(source,b){
  const before=source.slice(0,b.end+1),at=Math.max(before.lastIndexOf('\nask('),before.lastIndexOf('\nask_num('))
  const s=at<0?null:source.slice(at).match(/^\nask(?:_num)?\(\s*"((?:[^"\\]|\\.)*)"/)
  try{return s?JSON.parse('"'+s[1]+'"'):null}catch{return null}
}
/** where a passage is in the saved text: [{start,end,text(new line or value)}], or null if that is not certain */
function places(text,source,b,pdf){
  const one=list=>list.length===1?list:null
  if(b.kind==='Quiz'){
    const q=question(source,b);if(q===null)return null
    const starts=all(text,new RegExp('(\\*\\*Q\\.\\*\\* )'+plain(q)+'(?= ?\\n| <span class="rm1-quiz)','g'))
    if(starts.length!==1)return null
    const from=starts[0].end,stop=text.slice(from).search(/\*\*Q\.\*\* |\n:::::/),part=text.slice(from,stop<0?undefined:from+stop)
    if(b.value===q)return starts
    const v=plain(b.value)
    const why=()=>all(part,new RegExp(pdf?'(\\. )'+v+'(?=\\n)':'(</strong> )'+v+'(?=</div>|</span>)','g'),from)
    const option=()=>all(part,new RegExp(pdf?'(\\([a-h]\\) |\\\\\\([a-h]\\\\\\) )'+v+'(?=\\\\?\\n|\\. )':'(<span>)'+v+'(?=</span>)','g'),from)
    const o=option(),w=why()
    if(!pdf)return one([...o,...w])
    // the PDF gives the explanation of the right answer only, and the right answer twice
    return b.slot==='option'?(o.length&&o.length<3?o:null):w.length<2?w:null
  }
  if(b.mode==='quoted')return one(all(text,new RegExp('(!\\[)'+plain(b.value)+'(?=\\]\\()','g')))
  const [ls,le]=lineOf(source,b),line=source.slice(ls,le)
  const same=(t,from)=>all(t,new RegExp('(^|\\n)'+line.split(inlineR).map(plain).join('([^\\n]*?)')+'(?=\\n|$)','g'),from)
  const found=same(text,0)
  if(found.length<2)return one(found)
  // the same line more than once, such as a heading used in several sections: look in this
  // section (each starts with a comment) and take the one with the same number
  const first=source.split('\n')[0],at=text.indexOf(first)
  if(!first.startsWith('<!-- Section')||at<0)return null
  const next=text.indexOf('\n<!-- Section',at+1),here=same(text.slice(at,next<0?undefined:next),at),mine=same(source,0)
  return here.length===mine.length?one(here.filter((_,k)=>mine[k].start===ls)):null
}
const lineOf=(source,b)=>{const e=source.indexOf('\n',b.end);return [source.lastIndexOf('\n',b.start-1)+1,e<0?source.length:e]}
/** finds a passage in all the saved texts; null if one of them doesn't have it exactly once */
function locate(saved,source,b){
  const list=[]
  for(const s of saved){
    const p=places(s.markdown,source,b,s.pdf)
    if(!p)return null
    if(b.kind==='Quiz'&&!s.pdf&&b.slot===undefined)b.slot=s.markdown.slice(p[0].start-6,p[0].start)==='<span>'?'option':'text'
    list.push([s,p])
  }
  return list
}
function savedOf(root,file){
  return savedFiles(root,file).map(f=>{const json=JSON.parse(read(join(root,f)));return {file:f,json,markdown:json.result.markdown,pdf:f.endsWith('typ.json')}})
}

// ---- mark ------------------------------------------------------------------
export function mark(root,raw,out){
  const pages=existsSync(join(raw,'index.html'))?[[HOME,'index','index.html']]:[]
  for(const id of existsSync(join(raw,'modules'))?readdirSync(join(raw,'modules')).sort():[])
    for(const f of readdirSync(join(raw,'modules',id)).filter(f=>/^[a-z0-9-]+\.html$/.test(f)&&f!=='solutions.html'))
      pages.push([id,f.slice(0,-5),'modules/'+id+'/'+f])
  let n=0;const left=[]
  for(const [id,slug,file] of pages){
    const s=sourcesOf(root,id,slug),html=read(join(raw,file))
    if(!s||!html.includes('id="quarto-document-content"'))continue
    const saved=Object.fromEntries(Object.keys(s.files).map(f=>[f,savedOf(root,f)]))
    const blocks=identify(s.files,html).filter(b=>{
      if(b.kind==='Page title'||b.kind==='Subtitle'||b.mode==='computed')return false   // titles are also in _quarto.yml
      if(locate(saved[b.file],s.files[b.file],b))return true
      left.push(file+' line '+b.line+', '+b.kind+': '+b.value.slice(0,70));return false
    }).map((b,i)=>({...b,i}))
    let marked=html
    for(const b of [...blocks].sort((a,b)=>b.node.start-a.node.start))
      marked=marked.slice(0,b.node.start)+'<span data-rm-edit="'+b.i+'">'+marked.slice(b.node.start,b.node.end)+'</span>'+marked.slice(b.node.end)
    const data={src:s.src,slug,moduleId:id,label:id===HOME?'Unit home':'Module '+Number(id.slice(0,2)),
      version:fingerprint(s.files),
      blocks:blocks.map(b=>({i:b.i,kind:b.kind,value:b.value,mode:b.mode,file:b.file,start:b.start,end:b.end,
        ...(b.tokens?.length?{tokens:b.tokens.map(({source,visible})=>({source,visible}))}:{}),...(b.kind==='Heading'&&b.node.anchor?{anchor:b.node.anchor}:{})}))}
    mkdirSync(dirname(join(out,file)),{recursive:true})
    writeFileSync(join(out,file),marked)
    writeFileSync(join(out,file.replace(/html$/,'json')),JSON.stringify(data))
    n+=blocks.length
  }
  if(process.env.MLB_EDITOR_LIST)for(const l of left)console.log('    not editable: '+l)
  return [pages.length,n,left.length]
}

// ---- publish ---------------------------------------------------------------
export const pageData=html=>JSON.parse(html.match(/<script id="mlb-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1]||'null')
export function apply(root,draft){
  const {moduleId:id,slug,version,summary,changes}=draft
  if(draft.site!=='mlb')throw Error('These edits are not for this site.')
  if(id!==HOME&&!/^0[1-9]-[a-z-]+$/.test(id)||!/^[a-z0-9-]+$/.test(slug)||id===HOME&&slug!=='index')throw Error('Unsupported page')
  const page='docs/'+(id===HOME?'':'modules/'+id+'/')+slug+'.html'
  const s=existsSync(join(root,page))&&sourcesOf(root,id,slug),data=s&&pageData(read(join(root,page)))
  if(!data)throw Error('Unsupported page')
  if(data.version!==version||fingerprint(s.files)!==version)throw Error('Page has changed. Refresh and reapply your edits to the latest version.')
  if(typeof summary!=='string'||!summary.trim()||summary.length>100||/[\x00-\x1f]/.test(summary))throw Error('Invalid summary')
  if(!Array.isArray(changes)||!changes.length||changes.length>data.blocks.length)throw Error('Invalid edits')
  const seen=new Set(),touched=new Set(),sources=s.files,saved=Object.fromEntries(Object.keys(sources).map(f=>[f,savedOf(root,f)]))
  // from the end of each file, so that the positions of the earlier passages stay right
  const order=changes.map(c=>({...c,b:data.blocks[c.i]}))
  for(const {i,b,value} of order){
    if(!Number.isInteger(i)||!b||seen.has(i)||b.value===value)throw Error('Invalid field')
    if(!(b.file in sources))throw Error('Invalid field')
    seen.add(i)
  }
  for(const {b,value} of order.sort((a,c)=>c.b.start-a.b.start)){
    const block={...b,tokens:b.tokens?.map(t=>({...t,markup:t.visible})),node:{at:0,start:0,end:0,anchor:b.anchor||''}}
    const paragraphs=parts(value),source=sources[b.file],where=locate(saved[b.file],source,block)
    if(!where)throw Error('The saved results in _freeze/ do not match the notes. Render the module on your computer first.')
    let now
    if(paragraphs.length===1)now=revise(block,value,source,'').source
    else{
      if(b.kind!=='Paragraph'||b.mode!=='text'||b.tokens?.length||b.value.includes('\x60'))
        throw Error('Only ordinary paragraphs can be split. Keep code, references and other fields together.')
      for(const p of paragraphs)revise(block,p,source,'')
      now=source.slice(0,b.start)+paragraphs.join('\n\n')+source.slice(b.end)
    }
    // the same change in the saved text
    const [ls,le]=lineOf(source,b),line=now.slice(ls,le+now.length-source.length)
    const codes=source.slice(ls,le).match(new RegExp(inlineR,'g'))||[]
    for(const [s,places] of where)for(const p of places.sort((a,c)=>c.start-a.start)){
      let text=value
      if(b.mode!=='quoted'){
        const values=p.m.slice(2),used=new Set()
        text=line.replace(new RegExp(inlineR,'g'),c=>{const k=codes.findIndex((x,i)=>x===c&&!used.has(i));used.add(k);return values[k]})
      }
      s.markdown=s.markdown.slice(0,p.start)+text+s.markdown.slice(p.end)
    }
    sources[b.file]=now
    touched.add(b.file)
  }
  const files=[...touched]
  for(const f of touched){
    writeFileSync(join(root,f),sources[f])
    for(const s of saved[f]){
      s.json.result.markdown=s.markdown
      // Quarto uses the saved results while the page's own .qmd has this fingerprint
      if(!f.split('/').at(-1).startsWith('_'))s.json.hash=createHash('md5').update(sources[f]).digest('hex')
      writeFileSync(join(root,s.file),JSON.stringify(s.json,null,2))
      files.push(s.file)
    }
  }
  return {files,page,data}
}
function run(cmd,args,cwd){
  const r=spawnSync(cmd,args,{cwd,encoding:'utf8',maxBuffer:5e7,env:{...process.env,MLB_DRAFT:''}})
  if(r.status!==0){console.error((r.stdout||'').slice(-3000)+(r.stderr||r.error?.message||'').slice(-5000));throw Error(cmd+' '+args.join(' ')+' failed. See the log above.')}
}
const output=html=>[...html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(m=>m[1].replace(/<[^>]+>/g,'')).join('\n')
export function publish(root,draft){
  const temp=mkdtempSync(join(tmpdir(),'mlb-edit-'))
  try{
    const skip=/^(_site|\.quarto|\.git)(\/|$)/
    for(const n of readdirSync(root).filter(n=>!skip.test(n)))cpSync(join(root,n),join(temp,n),{recursive:true,filter:p=>!skip.test(relative(root,p))})
    const {files,page,data}=apply(temp,draft)
    const home=data.moduleId===HOME,folder=home?'':'modules/'+data.moduleId+'/'
    const before=read(join(root,page)),published=JSON.parse(read(join(root,'docs/search.json')))
    console.log('Rendering the site with the saved results…')
    // the whole site: Quarto runs the R code again if only some of the pages are rendered
    run('quarto',['render'],temp)
    const after=read(join(temp,page)),now=pageData(after)
    if(!now)throw Error('The editor could not be attached to the new page.')
    // the text edits must be there, and nothing else may have changed
    for(const {i,value} of draft.changes)for(const p of parts(value))
      if(!now.blocks.some(b=>b.kind===data.blocks[i].kind&&b.value===p))throw Error('An edited field is missing after rendering. Review the Markdown.')
    if(output(before)!==output(after))throw Error('The code or R output on this page came out different from the published page, so nothing was published. Render the site on your computer instead.')
    const rows=JSON.parse(read(join(temp,'_site/search.json'))),mine=r=>r.href.split('#')[0]===folder+data.slug+'.html'
    const entries=rows.filter(mine),at=published.findIndex(mine),index=published.filter(r=>!mine(r))
    if(entries.length)index.splice(at<0?index.length:at,0,...entries)
    writeFileSync(join(root,'docs/search.json'),JSON.stringify(entries.length?index:published,null,2))
    const result=[...files,page,...(home?[]:['docs/'+folder+'index.pdf'])]
    if(!home){
      const pdf=readFileSync(join(temp,result.at(-1)))
      if(pdf.length<50000||pdf.subarray(0,5).toString()!=='%PDF-')throw Error('The PDF did not finish rendering.')
    }
    for(const f of result)copyFileSync(join(temp,f),join(root,f))
    return result
  }finally{rmSync(temp,{recursive:true,force:true})}
}
if(process.argv[1]?.endsWith('mlb.mjs')){
  if(process.argv[2]==='mark'){
    const [pages,n,left]=mark(process.cwd(),process.argv[3],process.argv[4])
    console.log('  lecturer editor: '+n+' editable passages on '+pages+' pages, '+left+' left out')
  }else{
    const draft=JSON.parse(process.env.MLB_DRAFT||'null')
    if(!draft)throw Error('No edits given')
    for(const f of publish(process.cwd(),draft))console.log('  '+f)
  }
}
