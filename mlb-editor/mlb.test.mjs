import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {apply,pageData} from './mlb.mjs'
// runs on the unit itself, after a render: node --test mlb-editor/mlb.test.mjs (from the MLB folder)
const root=process.cwd(),read=f=>readFileSync(f,'utf8')
const modules=readdirSync('docs/modules').filter(m=>/^\d/.test(m))
const pages=[['home','index','index.html'],...modules.flatMap(m=>readdirSync('docs/modules/'+m).filter(f=>f.endsWith('.html')).map(f=>[m,f.slice(0,-5),'modules/'+m+'/'+f]))]
  .filter(p=>pageData(read('docs/'+p[2])))
function copy(t){
  const dir=mkdtempSync(join(tmpdir(),'mlb-editor-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  for(const n of ['index.qmd','modules','docs/index.html','docs/modules','_freeze'])cpSync(join(root,n),join(dir,n),{recursive:true,filter:p=>!/_files$|figure-|\.pdf$/.test(p)})
  return dir
}
const draft=([moduleId,slug,file],changes)=>({site:'mlb',moduleId,slug,version:pageData(read('docs/'+file)).version,summary:'Test',changes})
const saved=f=>JSON.parse(f).result.markdown
const edited=b=>b.mode==='equation'?b.value+' + 1':b.value+' (edited)'
test('every page has the editor',()=>assert.ok(pages.length>50))
for(const group of ['home',...modules])test('every passage can be edited, in the notes and in the saved results: '+group,t=>{
  const dir=copy(t);let n=0
  for(const p of pages.filter(p=>p[0]===group)){
    const blocks=pageData(read('docs/'+p[2])).blocks
    // all the passages of the page at once
    const {files}=apply(dir,draft(p,blocks.map(b=>({i:b.i,value:edited(b)}))))
    for(const f of files){
      const now=read(join(dir,f)),was=read(f),json=f.endsWith('.json')
      // an edited heading also gets its old address ({#id}), so that links to it still work
      const undo=s=>s.replaceAll(' (edited)','').replaceAll(/ \+ 1(?=\n?\$\$)/g,'').replace(/^(#+ .*?)\s*\{[^}\n]*\}$/gm,'$1').split('\n')
      const a=json?saved(now):now,b=json?saved(was):was
      const x=undo(a),y=undo(b),k=x.findIndex((l,i)=>l!==y[i])
      assert.ok(k<0&&x.length===y.length,f+': something else changed: '+x[k]+' / '+y[k])
      if(f.endsWith('html.json')||!json)assert.equal(a.split(' (edited)').length-1,blocks.filter(x=>x.mode!=='equation'&&(x.file===f||json&&files.includes(x.file))).length,f)
      writeFileSync(join(dir,f),was)
    }
    n+=blocks.length
  }
  assert.ok(n)
})
test('several edits on one page land in the right places',t=>{
  const dir=copy(t),p=pages.find(p=>p[1]==='bootstrap'),bs=pageData(read('docs/'+p[2])).blocks.filter(b=>b.kind==='Paragraph'&&!b.tokens)
  const {files}=apply(dir,draft(p,[bs[1],bs[3],bs[2]].map((b,k)=>({i:b.i,value:'Paragraph number '+k+'.'}))))
  assert.equal(files.length,4)                 // the notes, and the saved page, module page and PDF
  for(const f of files){const s=f.endsWith('.json')?saved(read(join(dir,f))):read(join(dir,f));for(const k of [0,1,2])assert.ok(s.includes('\nParagraph number '+k+'.\n'),f)}
})
test('a calculated value or dataset link keeps its result',t=>{
  const dir=copy(t),p=pages.find(p=>p[1]==='bootstrap'),b=pageData(read('docs/'+p[2])).blocks.find(b=>b.tokens)
  const {files}=apply(dir,draft(p,[{i:b.i,value:'See '+b.value.match(/⟦[^⟧]+⟧/)[0]+' first.'}]))
  assert.match(read(join(dir,files[0])),/\nSee `r dataset\("bmd"\)` first\.\n/)
  assert.match(saved(read(join(dir,files[1]))),/\nSee <button [^\n]*bmd\.csv<\/button> first\.\n/)
})
test('stale, foreign and unsafe drafts are refused',t=>{
  const dir=copy(t),p=pages.find(p=>p[1]==='bootstrap'),b=pageData(read('docs/'+p[2])).blocks.find(b=>b.kind==='Paragraph'&&!b.tokens),d=draft(p,[{i:b.i,value:'New.'}])
  assert.throws(()=>apply(dir,{...d,version:'old'}),/Page has changed/)
  assert.throws(()=>apply(dir,{...d,site:'site2'}),/not for this site/)
  assert.throws(()=>apply(dir,{...d,moduleId:'../site'}),/Unsupported page/)
  assert.throws(()=>apply(dir,{...d,changes:[{i:b.i,value:'<script>x</script>'}]}),/Use plain text/)
  assert.throws(()=>apply(dir,{...d,changes:[{i:b.i,value:'Run `r 1+1`.'}]}),/inline code/)
  const f=join(dir,'_freeze/modules/03-resampling/index/execute-results/typ.json'),was=read(f)
  writeFileSync(f,was.replaceAll(b.value.slice(0,20),'Something else'))
  assert.throws(()=>apply(dir,d),/saved results/)
  writeFileSync(f,was)
  writeFileSync(join(dir,b.file),read(b.file)+'\nchanged by hand\n')
  assert.throws(()=>apply(dir,d),/Page has changed/)
})
