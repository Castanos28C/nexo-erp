const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const routes = {
  '/': ['index.html', 'text/html'],
  '/src/styles.css': ['src/styles.css', 'text/css'],
  '/src/app.js': ['src/app.js', 'text/javascript'],
};
let browser, server, base;
before(async () => {
  server = http.createServer((req, res) => {
    const route = routes[req.url];
    if (!route) {res.writeHead(404); return res.end();}
    res.writeHead(200, {'Content-Type': route[1]});
    fs.createReadStream(path.join(root, route[0])).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
});
after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});
async function scenario(run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try { await page.goto(base); await run(page); assert.deepEqual(errors, []); }
  finally { await context.close(); }
}
const nav = (p, label) => p.getByRole('navigation').getByRole('button', {name: label, exact: true}).click();
const fill = (p, name, value) => p.locator('dialog [name="'+name+'"]').fill(String(value));
const save = p => p.getByRole('button', {name: 'Guardar', exact: true}).click();
const records = p => p.evaluate(() => JSON.parse(localStorage.getItem('nexo01')));
test('all 11 modules render; initial demo contains stock alerts', async () => scenario(async p => {
  assert.match(await p.locator('#view').innerText(), /Alertas de inventario/);
  for (const name of ['Empresas','Inventario','Compras','Gastos','Presupuestos','Clientes','Proveedores','Cotizaciones','Facturas','Reportes','Inicio']) {
    await nav(p,name);
    assert.equal(await p.locator('#view h2').first().innerText(),name);
  }
}));
test('company isolation and persistence across reload', async () => scenario(async p => {
  await nav(p,'Empresas');
  await p.getByRole('button',{name:'Nueva empresa'}).click();
  await fill(p,'name','Empresa prueba'); await fill(p,'rnc','DEMO'); await save(p);
  await nav(p,'Inventario');
  assert.match(await p.locator('#view').innerText(), /No hay registros/);
  await p.getByRole('button',{name:'+ Nuevo producto'}).click();
  for (const [key,value] of Object.entries({code:'TEST-1',name:'Producto prueba',qty:10,min:2,cost:100,price:200})) await fill(p,key,value);
  await save(p); await p.reload(); await nav(p,'Inventario');
  assert.match(await p.locator('#view').innerText(),/Producto prueba/);
  await p.locator('#company').selectOption('demo'); await nav(p,'Inventario');
  assert.doesNotMatch(await p.locator('#view').innerText(),/Producto prueba/);
}));
test('purchase, quotation conversion, and stock change', async () => scenario(async p => {
  await nav(p,'Compras'); await p.getByRole('button',{name:'+ Registrar compra'}).click();
  await p.locator('dialog [name="pid"]').selectOption('p1');
  await fill(p,'supplier','Proveedor de prueba'); await fill(p,'qty',5); await fill(p,'cost',450); await save(p);
  let state = await records(p); assert.equal(state.companies[0].products[0].qty,130);
  await nav(p,'Cotizaciones'); await p.getByRole('button',{name:'+ Nuevo documento'}).click();
  await fill(p,'client','Cliente prueba'); await p.locator('dialog [name="pid"]').selectOption('p1');
  await fill(p,'qty',2); await fill(p,'price',500); await fill(p,'tax',18); await save(p);
  p.once('dialog', dialog => dialog.accept());
  await p.getByRole('button',{name:'Facturar',exact:true}).click();
  state=await records(p);
  assert.equal(state.companies[0].products[0].qty,128);
  assert.equal(state.companies[0].quotes[0].status,'Facturada');
  assert.equal(state.companies[0].invoices[0].amount,1180);
  await nav(p,'Facturas'); await p.getByRole('button',{name:'Ver',exact:true}).click();
  assert.match(await p.locator('#view').innerText(),/NO FISCAL/);
}));
test('duplicate product code is rejected', async () => scenario(async p => {
  await nav(p,'Inventario'); await p.getByRole('button',{name:'+ Nuevo producto'}).click();
  await fill(p,'code','p001'); await fill(p,'name','Duplicado');
  const alert = new Promise(resolve => p.once('dialog', async d => { const msg=d.message(); await d.accept(); resolve(msg); }));
  await save(p); assert.match(await alert,/Ya existe/);
  assert.equal(await p.locator('dialog').isVisible(),true);
  const stored = await records(p); assert.equal(stored?.companies[0].products.length ?? 3,3);
}));
test('expense and budget calculations and backup export', async () => scenario(async p => {
  await nav(p,'Gastos'); await p.getByRole('button',{name:'+ Nuevo registro'}).click();
  await fill(p,'name','Gasto ficticio'); await fill(p,'amount',750); await save(p);
  const state = await records(p); assert.equal(state.companies[0].expenses[0].amount,750);
  await nav(p,'Presupuestos'); assert.match(await p.locator('#view').innerText(),/Disponible/);
  const pending = p.waitForEvent('download');
  await p.getByRole('button',{name:'Exportar respaldo'}).click();
  const download = await pending;
  assert.equal(download.suggestedFilename(),'nexo-respaldo.json');
  assert.equal(JSON.parse(fs.readFileSync(await download.path(),'utf8')).companies[0].expenses[0].amount,750);
}));
