import test from 'node:test'
import assert from 'node:assert/strict'
import {review,cartRow,markdown,scriptFor} from './dist/analysis.mjs'
import {total} from './dist/fixture.mjs'
const frame=(n,price=80,billed=Math.min(n,2))=>({t:n*2,text:'Unit price $'+price+'\nQuantity - '+n+' +\nTotal $'+price*billed})
const issue=review([1,2,2,3,3].map(n=>frame(n)))
test('find first price mismatch without counting duplicate frames',()=>{
  assert.equal(issue.steps.length,3)
  assert.equal(issue.target.qty,3)
  assert.equal(issue.expected,'3 × $80 = $240.')
  assert.match(issue.actual,/160/)
  assert.match(scriptFor(issue),/240/)
})
test('different quantities and prices work',()=>{
  const d=review([frame(1,43),frame(6,43)])
  assert.equal(d.expected,'6 × $43 = $258.')
  assert.equal(scriptFor(d),'')
})
test('exclude mixed currencies and missing fields',()=>{
  assert.equal(cartRow('Unit price $80\nQuantity 2\nTotal £160'),null)
  assert.equal(cartRow('Quantity 1'),null)
})
test('matching totals are not errors',()=>{
  assert.match(review([frame(1),frame(2)]).title,/match the sampled/)
})
test('no invention when there is no text',()=>{
  const blank=review([{t:0,text:''}])
  assert.equal(blank.steps.length,0)
  assert.equal(blank.kind,'general')
})
test('error messages are shown as evidence',()=>{
  const d=review([{t:0,text:'Save'},{t:3,text:'Save failed'}])
  assert.match(d.actual,/Save failed/)
  assert.match(markdown('my.mp4',d,{steps:'Tap Save',expected:'Saved',actual:'Not saved'}),/Tap Save/)
})
test('reproduce bug and compare corrected logic',()=>{
  assert.equal(total(3),160)
  for(let n=1;n<=8;n++)assert.equal(total(n,true),n*80)
})
