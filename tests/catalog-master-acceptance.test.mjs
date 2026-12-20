import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../data/nova-catalog.json' with { type: 'json' };
import advice from '../data/nova-product-advice.my.json' with { type: 'json' };
test('master catalog has 32 canonical product rows with consistent metadata',()=>{
  assert.deepEqual(catalog.map(p=>p.code),Array.from({length:32},(_,i)=>'NV-'+(i+1).toString().padStart(3,'0')));
  for(const p of catalog){
    assert.equal(p.id,p.code);
    assert.ok(['Men','Women','Unisex'].includes(p.category));
    assert.equal(p.category,p.tag);
    assert.equal(p.scentType,p.familyLabel);
    assert.equal(p.longevityHours,6);
    assert.ok(p.name && p.bioMyanmar);
    assert.ok(advice[p.id]?.scent);
  }
});
test('owner-specified catalog corrections match all seven SKU expectations',()=>{
  for(const [code,name,category,familyLabel] of [
    ['NV-001','Blue Essence','Men','Woody Aromatic'],
    ['NV-005','Acqua Marine','Men','Aquatic Citrus'],
    ['NV-009','Miss Charm','Women','Floral'],
    ['NV-021','Wood & Sea Salt','Unisex','Fresh Aromatic'],
    ['NV-029','Oud Sublime','Unisex','Fresh Aquatic'],
    ['NV-031','Her Grace','Women','Fruity Floral'],
    ['NV-032','Pure Game','Men','Floral Gourmand'],
  ]) {
    const p=catalog.find(x=>x.code===code);
    assert.deepEqual([p.name,p.category,p.familyLabel],[name,category,familyLabel]);
  }
  assert.match(advice['NV-029'].scent,/Fresh Aquatic/);
  assert.doesNotMatch(advice['NV-029'].scent,/Arabic|\boud\b|သစ်သား/i);
  assert.match(advice['NV-032'].scent,/Floral Gourmand/);
});
