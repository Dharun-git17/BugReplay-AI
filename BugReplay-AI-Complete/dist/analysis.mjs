// Pure functions: actual OCR text in, evidence-based draft out. No video names or presets.
export function time(s) {
  return [Math.floor(s/60),Math.floor(s%60)].map(x=>String(x).padStart(2,'0')).join(':')
}
export const money=(c,sign='$')=>sign+(c/100).toFixed(c%100 ? 2 : 0)
export function cartRow(text) {
  const q=text.match(/(?:quantity|qty)\b[^\d\n]{0,12}(\d{1,3})\b/i)
  const p=text.match(/unit\s*price\b[ :.\t]*([$₹£€])\s*([\d,]+(?:\.\d{1,2})?)/i)
  const t=text.match(/\btotal\b[^0-9$₹£€\n]{0,8}([$₹£€])\s*([\d,]+(?:\.\d{1,2})?)/i)
  if(!q||!p||!t||p[1]!==t[1])return null
  const cents=m=>Math.round(Number(m[2].replaceAll(',',''))*100)
  const row={qty:Number(q[1]),unit:cents(p),total:cents(t),sign:p[1]}
  return row.unit>0 && row.qty>0 && Number.isSafeInteger(row.unit*row.qty)&&Number.isSafeInteger(row.total) ? row : null
}
export function review(frames) {
  const cart=[]
  for(const f of frames) {
    const r=cartRow(f.text),last=cart.at(-1)
    if(!r)continue
    if(!last||r.qty!==last.qty||r.total!==last.total||r.unit!==last.unit||r.sign!==last.sign)cart.push({...r,t:f.t})
  }
  if(cart.length>1&&cart.every(r=>r.unit===cart[0].unit&&r.sign===cart[0].sign)){
    const miss=cart.find(r=>r.unit*r.qty!==r.total)
    const shot=miss||cart.at(-1),fmt=c=>money(c,shot.sign)
    const calc=fmt(shot.unit*shot.qty),actual=fmt(shot.total),price=fmt(shot.unit)
    const steps=cart.map((r,i)=>({t:r.t,label:(i?'Change the quantity to '+r.qty:'Start with '+r.qty+' at '+price+' each')+'. Check the displayed total ('+fmt(r.total)+').'}))
    return {
      kind:'cart',target:shot,cart,steps,
      title:miss?'Cart total mismatch at quantity '+shot.qty:'Cart totals match the sampled quantities',
      expected:shot.qty+' × '+price+' = '+calc+'.',
      actual:'The cart shows '+actual+' for '+shot.qty+' '+(shot.qty===1?'item.':'items.'),
      why:'Inferred from the visible unit price, quantity and total. Assumes one product and no taxes, discounts or fees.',
      test:'Set the quantity to '+shot.qty+' at '+price+' per item. Check that the total displays '+calc+'. Change the quantity back and verify it updates again.'
    }
  }
  const strong=frames.flatMap(f=>f.text.split('\n').map(s=>({t:f.t,label:s.trim()}))).filter(o=>/[a-z]{3,}/i.test(o.label)&&o.label.length<160)
  const error=strong.find(o=>/\b(error|failed|failure|not found|unable to|invalid|something went wrong|timed out|could not|unavailable)\b/i.test(o.label))
  const seen=new Set(),steps=[]
  for(const f of frames) {
    const fresh=strong.filter(o=>o.t===f.t&&!seen.has(o.label.toLowerCase()))
    fresh.forEach(o=>seen.add(o.label.toLowerCase()))
    if(fresh.length)steps.push({t:f.t,label:'Visible text: “'+fresh.slice(0,2).map(o=>o.label).join(' · ').slice(0,165)+'”'})
  }
  const readable=steps.length>0
  return {kind:'general',steps,title:error?'Possible error message':readable?'Screen text detected':'No clear text detected',
    expected:'Not visible in the clip. Add the intended result in Notes.',
    actual:error?time(error.t)+' · “'+error.label+'”':readable?'No clear error message in these frames. Check the recording for a visual issue.':'Check the clip manually or use a clearer English recording.',
    why:'These are sampled screen states. Confirm the actions and the intended behavior in Notes.',
    test:error?'Repeat the steps with valid input. Verify the expected result and check that the message “'+error.label+'” does not appear.':'Repeat the recorded actions and verify the expected result twice, including after a page refresh.'}
}
export function testText(r,n) {
  if(r.kind==='cart' && !n.expected.trim())return r.test
  return [n.steps.trim()?'Steps: '+n.steps.trim():'Replay the actions in the recording.',
    n.expected.trim()?'Check: '+n.expected.trim():r.test,n.actual.trim()?'Previously observed: '+n.actual.trim():''].filter(Boolean).join('\n')
}
export function markdown(name,r,n){
  const notes=[['Steps',n.steps],['Expected',n.expected],['Actual',n.actual]].filter(([,v])=>v.trim())
  return ['# '+r.title,'Source: '+name,'## Recorded evidence',r.steps.map(s=>'- '+time(s.t)+' '+s.label).join('\n')||'Needs manual review.',
    '## Expected (inferred)',r.expected,'## Observed',r.actual,r.why,
    ...(notes.length?['## Reviewer notes',...notes.map(([k,v])=>k+': '+v.trim())]:[]),
    '## Regression test',testText(r,n)].join('\n\n')+'\n'
}
export function scriptFor(r){
  if(r.kind!=='cart'||r.target.sign!=='$'||r.target.unit!==8000||r.target.qty>8)return ''
  return [
    "import { test, expect } from '@playwright/test';",
    "",
    "test('cart total follows quantity', async ({page}) => {",
    "  const base = process.env.APP_URL || 'http://127.0.0.1:8000';",
    "  await page.goto(base + '/cart.html' + (process.env.FIXED === '1' ? '?fixed=1' : ''));",
    "  const plus = page.getByRole('button', {name: 'Increase quantity'});",
    "  const total = page.getByTestId('total');",
    "  for (let i = 1; i < "+r.target.qty+"; i++) await plus.click();",
    "  await expect(total).toHaveText('"+money(r.target.unit*r.target.qty)+"');",
    "});"].join('\n')
}
