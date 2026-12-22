const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../src/app.js'), 'utf8');

function setup() {
  const elements = {};
  const storage = {};
  const alerts = [];
  const ctx = vm.createContext({
    document: { getElementById(id) { return elements[id] ||= {innerHTML:'',textContent:'',showModal(){},close(){}}; } },
    localStorage: { getItem: key => storage[key] ?? null, setItem: (key,value) => storage[key]=value },
    FormData: class { constructor(target){this.data=target.data;} *[Symbol.iterator](){yield* Object.entries(this.data);} },
    alert: msg => alerts.push(msg), confirm: () => true, Intl, console, setTimeout,
  });
  vm.runInContext(source,ctx);
  const invoke = code => vm.runInContext(code,ctx);
  const state = () => JSON.parse(invoke('JSON.stringify(state)'));
  const submit = data => elements.form.onsubmit({preventDefault(){},target:{data}});
  return {elements,alerts,invoke,state,submit};
}

test('demo and all navigation modules generate content', () => {
  const a=setup();
  assert.match(a.elements.view.innerHTML,/Alertas de inventario/);
  for (const page of ['Empresas','Inventario','Compras','Gastos','Presupuestos','Clientes','Proveedores','Cotizaciones','Facturas','Reportes','Inicio']) {
    a.invoke('go('+JSON.stringify(page)+')');
    assert.match(a.elements.view.innerHTML,new RegExp('<h2>'+page+'</h2>'));
  }
});
test('new company has isolated records and product codes are unique', () => {
  const a=setup(); a.invoke('newCompany()'); a.submit({name:'Prueba',rnc:'DEMO'});
  assert.equal(a.state().companies[1].products.length,0);
  a.invoke('product()'); a.submit({code:'A1',name:'Item',qty:'10',min:'2',cost:'100',price:'120'});
  assert.equal(a.state().companies[1].products[0].qty,10);
  a.invoke('product()'); a.submit({code:'a1',name:'Duplicate',qty:'10',min:'2',cost:'1',price:'2'});
  assert.match(a.alerts.at(-1),/Ya existe/);
  assert.equal(a.state().companies[1].products.length,1);
  assert.equal(a.state().companies[0].products.length,3);
});
test('purchase updates stock; conversion creates one non-fiscal invoice', () => {
  const a=setup(); a.invoke('purchase()'); a.submit({pid:'p1',supplier:'Prueba',date:'2026-12-22',qty:'5',cost:'450'});
  assert.equal(a.state().companies[0].products[0].qty,130);
  a.invoke("doc('quotes')"); a.submit({client:'Prueba',date:'2026-12-22',pid:'p1',qty:'2',price:'500',tax:'18'});
  a.invoke('issue(db().quotes[0].id,true)');
  a.invoke('issue(db().quotes[0].id,true)');
  const company=a.state().companies[0];
  assert.equal(company.products[0].qty,128);
  assert.equal(company.quotes[0].status,'Facturada');
  assert.equal(company.invoices.length,1);
  assert.equal(company.invoices[0].amount,1180);
  a.invoke("printDoc('invoices',db().invoices[0].id)");
  assert.match(a.elements.view.innerHTML,/NO FISCAL/);
});
test('invalid negative quantity is rejected; insufficient stock prevents issue', () => {
  const a=setup();
  a.invoke('purchase()'); a.submit({pid:'p1',supplier:'Test',date:'2026-12-22',qty:'-1',cost:'5'});
  assert.equal(a.state().companies[0].products[0].qty,125);
  a.invoke("doc('invoices')"); a.submit({client:'Test',date:'2026-12-22',pid:'p3',qty:'1',price:'100',tax:'18'});
  a.invoke('issue(db().invoices[0].id)');
  assert.equal(a.state().companies[0].invoices[0].status,'Borrador');
  assert.match(a.alerts.at(-1),/Existencia insuficiente/);
});
test('reports reflect expenses and remaining budget', () => {
  const a=setup(); a.invoke("simple('expenses')"); a.submit({name:'Gasto',date:'2026-12-22',amount:'750'});
  a.invoke("go('Reportes')");
  assert.match(a.elements.view.innerHTML,/750\.00/);
  assert.match(a.elements.view.innerHTML,/99,250\.00/);
});
