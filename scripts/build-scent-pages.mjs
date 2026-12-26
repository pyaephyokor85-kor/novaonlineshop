import { fileURLToPath } from 'node:url';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { SHOP_ORIGIN, scentPath } from '../lib/scent-links.mjs';

const here = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(await readFile(resolve(here, 'data/nova-catalog.json'), 'utf8'));
const photoSnapshot = JSON.parse(await readFile(resolve(here, 'data/nova-photo-snapshot.json'), 'utf8'));
const prices = JSON.parse(await readFile(resolve(here, 'data/shop-pricing.json'), 'utf8'));
const paths = catalog.map(p => scentPath(p.id));
if (paths.length !== 32 || paths.includes(null) || new Set(paths).size !== 32) throw new Error('Expected 32 unique NOVA scent URLs');
const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const absoluteImage = image => /^https:\/\//.test(image) ? image : SHOP_ORIGIN + image;
const metadata = ({ title, description, path, image }) => [
  '<title>'+escape(title)+'</title>',
  '<meta name="description" content="'+escape(description)+'">',
  '<link rel="canonical" href="'+SHOP_ORIGIN+path+'">',
  '<meta property="og:title" content="'+escape(title)+'">',
  '<meta property="og:description" content="'+escape(description)+'">',
  '<meta property="og:url" content="'+SHOP_ORIGIN+path+'">',
  '<meta property="og:image" content="'+escape(absoluteImage(image))+'">',
  '<meta property="og:image:alt" content="'+escape(title)+'">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:image" content="'+escape(absoluteImage(image))+'">'
].join('\n');
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + ['/',...paths].map(path => '  <url><loc>'+SHOP_ORIGIN+path+'</loc></url>').join('\n')+'\n</urlset>\n';
if (process.argv.includes('--write-sitemap')) {
  await writeFile(resolve(here, 'public/sitemap.xml'), sitemap);
} else {
  const dist = resolve(here, 'dist');
  const file = resolve(dist, 'index.html');
  const shell = await readFile(file,'utf8');
  if (!/<div\s+id=["']root["']\s*>\s*<\/div>/i.test(shell)) throw new Error('Cannot locate Expo root');
  const attach = (info, body) => shell
    .replace(/<title>[\s\S]*?<\/title>/gi,'')
    .replace(/<meta\s+name=["']description["'][^>]*>/gi,'')
    .replace(/<link\s+rel=["']canonical["'][^>]*>/gi,'')
    .replace(/<\/head>/i,() => metadata(info)+'\n</head>')
    .replace(/<div\s+id=["']root["']\s*>\s*<\/div>/i,()=>'<div id="root"><main style="max-width:720px;margin:24px auto;padding:16px;font:16px/1.6 system-ui;color:#102b62">'+body+'</main></div>');
  const homeTitle = 'NOVA Inspired Perfume | Online Shop';
  await mkdir(resolve(dist,'scent'),{recursive:true});
  const customerLabels = await readFile(resolve(here,'lib/customer-labels.mjs'),'utf8');
  await writeFile(resolve(dist,'atelier','assets','customer-labels.js'),customerLabels.replace('export function canonicalCustomerReply','function canonicalCustomerReply'));
  await mkdir(resolve(dist,'og'),{recursive:true});
  await copyFile(resolve(here,'assets','new-year-gift.jpg'),resolve(dist,'og','new-year-gift.jpg'));
  const homeImage = '/og/nova-perfume-set.png';
  await copyFile(resolve(here,'assets','nova-perfume-set.png'),resolve(dist,'og','nova-perfume-set.png'));
  const previewOrigin = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : SHOP_ORIGIN;
  const publicCatalog = catalog.map(({id,code,name,category,family,familyLabel,scentType,bioMyanmar,longevityHours}) =>
    ({id,code,name,category,family,familyLabel,scentType,bioMyanmar,longevityHours,image:id === 'NV-029' ? '/og/nv-029-fresh-aquatic.jpg' : photoSnapshot[id]}));
  await writeFile(resolve(dist,'nova-catalog.json'),JSON.stringify(publicCatalog)+'\n');
  for (const [i,p] of catalog.entries()) {
    // Preview metadata uses the public owner-approved image; production has a live resolver for future Admin updates.
    const previewPhoto = publicCatalog[i].image;
    const image = process.env.VERCEL_ENV === 'preview' ? (previewPhoto.startsWith('/') ? previewOrigin+previewPhoto : previewPhoto) : '/og/scent/'+p.id+'.jpg';
    const title = p.id+' '+p.name+' | NOVA Inspired Perfume';
    const description = [p.familyLabel,p.bioMyanmar].filter(Boolean).join(' · ');
    const body = '<p><a href="/">NOVA Online Shop</a></p><h1>'+escape(p.id+' '+p.name)+'</h1><p>'+escape(p.familyLabel)+'</p><p>'+escape(p.bioMyanmar)+'</p><p>'+escape(prices.priceLabel)+'</p><p>အနံ့ခံချိန် '+escape(p.longevityHours.toLocaleString('my-MM-u-nu-mymr'))+' နာရီခန့်</p><p><a href="/?q='+escape(p.id)+'">ဆိုင်မှာ ရနံ့ရွေးရန်</a></p>';
    await writeFile(resolve(dist,'scent',p.id+'.html'),attach({title,description,path:paths[i],image},body));
  }
  const index = '<h1>NOVA Inspired Perfume</h1><p>NOVA ရနံ့ ၃၂ မျိုး</p><ul>'+catalog.map((p,i)=>'<li><a href="'+paths[i]+'">'+escape(p.id+' '+p.name)+'</a></li>').join('')+'</ul>';
  await writeFile(file,attach({title:homeTitle,description:'NOVA Inspired Perfume ရနံ့ ၃၂ မျိုးကို အွန်လိုင်းဆိုင်တွင် ကြည့်ရှုပါ။',path:'/',image:homeImage},index));
  await writeFile(resolve(dist,'404.html'),'<!doctype html><html lang="my"><meta charset="utf-8"><meta name="robots" content="noindex"><title>ရနံ့ မတွေ့ပါ | NOVA</title><h1>ရနံ့ မတွေ့ပါ</h1><p><a href="/">NOVA ဆိုင်သို့ ပြန်သွားရန်</a></p></html>\n');
  await writeFile(resolve(dist,'sitemap.xml'),sitemap);
}
