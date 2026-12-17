'use strict';
/* Catálogo Digital V0 · la estructura de "db" imita tablas (lista para PostgreSQL). */
const KEY = 'catalogo-digital';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const money = n => 'S/ ' + Number(n).toFixed(2);
const date = d => new Date(d).toLocaleString('es-PE', {dateStyle:'short', timeStyle:'short'});
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/* ---------- Datos y persistencia ---------- */
const MODULES = {
  dashboard:['Dashboard','layout-dashboard'], catalogo:['Catálogo','package'], precios:['Consulta de precios','tag'],
  admin:['Administración','settings'], historial:['Historial de precios','history'], reportes:['Reportes','download'],
  comentarios:['Comentarios y recomendaciones','message-square'], recibidos:['Comentarios recibidos','inbox'], usuarios:['Usuarios y permisos','users']
};
const ROLES = {trabajador:'Trabajador', admin:'Administrador', super:'Superadministrador'};

function seed() {
  const db = {categories:[], products:[], presentations:[], history:[], comments:[], users:[],
    perms:{trabajador:['dashboard','catalogo','precios','comentarios'],
           admin:['dashboard','catalogo','precios','comentarios','admin','historial','reportes','recibidos']}};
  db.categories = SEED.categories.map((name, i) => ({id:'c' + i, name}));
  SEED.products.forEach(([c, name, desc, keys, list], i) => {
    const code = 'P' + String(i + 1).padStart(3, '0');
    db.products.push({id:code, code, name, cat:'c' + c, desc, keys, active: i !== 14});
    list.split('|').forEach((item, j) => {
      const [label, price] = item.split(':');
      const sku = code + '-' + (j + 1);
      db.presentations.push({id:sku, pid:code, sku, name:label, price:+price, active:true, updated:'2026-10-15T09:00:00'});
    });
  });
  SEED.history.forEach(([sku, old, when]) => {
    const v = db.presentations.find(x => x.sku === sku);
    v.updated = when;
    db.history.push({id:uid(), vid:v.id, old, price:v.price, date:when, user:'Luis Rojas'});
  });
  db.users = SEED.users.map(([name, role]) => ({id:uid(), name, role}));
  return db;
}
let db, role = 'trabajador', view = 'dashboard', grid = true, sort = {key:'product', dir:1}, filters = {}, open = null;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
db = db || seed();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('No se pudo guardar en este navegador'); }
}

const product = id => db.products.find(p => p.id === id);
const category = id => db.categories.find(c => c.id === id)?.name || '';
const variants = pid => db.presentations.filter(v => v.pid === pid);
const priceRows = () => db.presentations.map(v => {
  const p = product(v.pid);
  return {...v, product:p.name, code:p.code, cat:p.cat, keys:p.keys, on:p.active && v.active};
});
const historyRows = () => db.history.map(h => {
  const v = db.presentations.find(x => x.id === h.vid);
  return {...h, product:product(v.pid).name, pres:v.name, sku:v.sku, pct:(h.price - h.old) / h.old * 100};
}).sort((a, b) => new Date(b.date) - new Date(a.date));

/* ---------- Componentes ---------- */
const badge = on => `<span class="badge ${on ? 'on' : ''}">${on ? 'Activo' : 'Inactivo'}</span>`;
const btn = (label, act, id = '', cls = 'sm') => `<button class="btn ${cls}" data-act="${act}" data-id="${esc(id)}">${label}</button>`;
const copy = (label, text) => btn(label, 'copy', text);
const table = (heads, rows) => rows.length
  ? `<div class="table"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : '<div class="card empty">No hay registros para mostrar.</div>';
const options = (list, value) => list.map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('');
const filterBar = extra => `<div class="bar">
  <input type="search" data-filter="q" placeholder="Buscar por nombre, código o palabra clave" value="${esc(filters.q)}">
  <select data-filter="cat">${options([['','Todas las categorías'], ...db.categories.map(c => [c.id, c.name])], filters.cat)}</select>
  <select data-filter="state">${options([['','Todos los estados'],['1','Activos'],['0','Inactivos']], filters.state)}</select>${extra || ''}</div><div id="out"></div>`;
const matches = (text, cat, active) =>
  text.toLowerCase().includes((filters.q || '').toLowerCase()) && (!filters.cat || cat === filters.cat) && (!filters.state || active === (filters.state === '1'));
const historyTable = list => table(['Producto','Presentación','Anterior','Nuevo','Variación','Fecha y hora','Usuario'],
  list.map(h => [esc(h.product), esc(h.pres), `<span class="num">${money(h.old)}</span>`, `<span class="num">${money(h.price)}</span>`,
    `<span class="num ${h.pct > 0 ? 'up' : 'down'}">${h.pct > 0 ? '+' : ''}${h.pct.toFixed(1)}%</span>`, `<span class="num">${date(h.date)}</span>`, esc(h.user)]));

/* ---------- Vistas ---------- */
const views = {
  dashboard() {
    const on = db.products.filter(p => p.active).length;
    return `<div class="grid">${[['Productos', db.products.length], ['Categorías', db.categories.length], ['Activos', on], ['Inactivos', db.products.length - on]]
      .map(([t, n]) => `<div class="card stat"><span class="muted">${t}</span><b class="num">${n}</b></div>`).join('')}</div>
      <h2>Últimos cambios de precios</h2>${historyTable(historyRows().slice(0, 5))}`;
  },
  catalogo: () => filterBar(btn('Cuadrícula', 'grid', '', grid ? 'sel' : '') + btn('Tabla', 'list', '', grid ? '' : 'sel')),
  precios: () => filterBar(),
  admin: () => `<div class="bar">${btn('Nuevo producto', 'editProduct', '', 'primary')}${btn('Nueva categoría', 'editCategory', '', '')}${btn('Restaurar datos iniciales', 'reset', '', '')}</div>
    ${table(['Código','Producto','Categoría','Estado','Acciones'], db.products.map(p => [esc(p.code), esc(p.name), esc(category(p.cat)), badge(p.active),
      btn('Editar', 'editProduct', p.id) + ' ' + btn(p.active ? 'Inactivar' : 'Activar', 'toggleProduct', p.id) + ' ' + btn('Presentaciones y precios', 'detail', p.id)]))}
    <h2>Categorías</h2>${table(['Nombre','Productos','Acciones'], db.categories.map(c => [esc(c.name), db.products.filter(p => p.cat === c.id).length,
      btn('Editar', 'editCategory', c.id) + ' ' + btn('Eliminar', 'deleteCategory', c.id)]))}`,
  historial: () => historyTable(historyRows()),
  reportes: () => `<div class="grid">${[['catalog','Catálogo de productos'],['prices','Lista de precios vigentes'],['history','Historial de precios']]
    .map(([id, t]) => `<div class="card"><p><b>${t}</b></p>${btn('Descargar CSV', 'report', id, 'primary')}</div>`).join('')}</div>`,
  comentarios: () => `<form class="card" id="comment" novalidate style="max-width:560px">
    <label class="field">Nombre<input name="name" maxlength="80"></label>
    <label class="field">Comentario o recomendación<textarea name="text" rows="6" maxlength="1500"></textarea></label>
    <div class="error"></div><button class="btn primary">Enviar comentario</button></form>`,
  recibidos: () => table(['Nombre','Comentario','Fecha de envío'], [...db.comments].reverse().map(c => [esc(c.name), esc(c.text), `<span class="num">${date(c.date)}</span>`])),
  usuarios: () => `<div class="bar">${btn('Nuevo usuario', 'editUser', '', 'primary')}</div>
    ${table(['Nombre','Rol','Acciones'], db.users.map(u => [esc(u.name), ROLES[u.role], btn('Editar', 'editUser', u.id) + ' ' + btn('Eliminar', 'deleteUser', u.id)]))}
    <h2>Permisos por módulo</h2><p class="muted">El superadministrador siempre tiene acceso total.</p>
    ${table(['Módulo','Trabajador','Administrador'], Object.keys(MODULES).filter(m => m !== 'usuarios').map(m => [MODULES[m][0],
      ...['trabajador','admin'].map(r => `<input type="checkbox" aria-label="${ROLES[r]}: ${MODULES[m][0]}" data-perm="${r}" value="${m}" ${db.perms[r].includes(m) ? 'checked' : ''} ${m === 'dashboard' ? 'disabled' : ''}>`)]))}`
};

/* Resultados filtrados (no redibuja el buscador, así no pierde el foco) */
function results() {
  const out = $('#out');
  if (!out) return;
  if (view === 'catalogo') {
    const list = db.products.filter(p => matches(`${p.name} ${p.code} ${p.keys} ${p.desc} ${variants(p.id).map(v => v.sku).join(' ')}`, p.cat, p.active));
    const from = p => variants(p.id).length ? 'Desde ' + money(Math.min(...variants(p.id).map(v => v.price))) : 'Sin precio';
    out.innerHTML = !list.length ? '<div class="card empty">Sin resultados. Prueba con otra búsqueda o filtro.</div>'
      : grid ? `<div class="grid">${list.map(p => `<button class="card" data-act="detail" data-id="${esc(p.id)}"><div class="initial">${esc(p.name[0])}</div><b>${esc(p.name)}</b>
          <div class="muted">${esc(p.code)} · ${esc(category(p.cat))}</div><p class="num">${from(p)}</p>${badge(p.active)}</button>`).join('')}</div>`
      : table(['Código','Producto','Categoría','Precio','Estado',''], list.map(p => [esc(p.code), esc(p.name), esc(category(p.cat)), `<span class="num">${from(p)}</span>`, badge(p.active), btn('Ver detalle', 'detail', p.id)]));
  }
  if (view === 'precios') {
    const list = priceRows().filter(r => matches(`${r.product} ${r.code} ${r.sku} ${r.keys}`, r.cat, r.on))
      .sort((a, b) => sort.dir * (sort.key === 'price' ? a.price - b.price : String(a[sort.key]).localeCompare(String(b[sort.key]), 'es', {numeric:true})));
    const head = (t, k) => `<span data-act="sort" data-id="${k}" role="button" tabindex="0" style="cursor:pointer">${t} ${sort.key === k ? (sort.dir > 0 ? '↑' : '↓') : '↕'}</span>`;
    out.innerHTML = table([head('Producto','product'), head('SKU','sku'), head('Presentación','name'), head('Precio','price'), 'Moneda', head('Actualizado','updated'), 'Copiar'],
      list.map(r => [esc(r.product) + (r.on ? '' : ' ' + badge(false)), `<span class="num">${esc(r.sku)}</span>`, esc(r.name), `<b class="num">${money(r.price)}</b>`, 'PEN',
        `<span class="num">${date(r.updated)}</span>`, copy('SKU', r.sku) + ' ' + copy('Precio', r.price.toFixed(2)) + ' ' + copy('Todo', `${r.product} ${r.name} (${r.sku}): ${money(r.price)}`)]));
  }
}

/* Panel lateral de detalle */
function panel(vid) {
  const p = product(open), el = $('#panel');
  el.classList.toggle('open', !!p);
  if (!p) return;
  const list = variants(p.id), v = list.find(x => x.id === vid) || list[0], edit = role !== 'trabajador' && allowed('admin');
  el.innerHTML = `${btn('Cerrar', 'close')}<h1>${esc(p.name)}</h1><p>${badge(p.active)} <span class="muted">${esc(p.code)} · ${esc(category(p.cat))}</span></p><p>${esc(p.desc)}</p>
    <h2>Presentaciones</h2><div class="bar">${list.map(x => btn(esc(x.name), 'pick', x.id, x === v ? 'sel' : '')).join('')}</div>
    ${v ? `<div class="card"><div class="muted num">SKU ${esc(v.sku)}</div><h1 class="num">${money(v.price)}</h1>${badge(v.active)}<p class="muted">Actualizado: ${date(v.updated)}</p>
      ${copy('Copiar SKU', v.sku)} ${copy('Copiar precio', v.price.toFixed(2))} ${edit ? btn('Editar presentación y precio', 'editVariant', v.id) + ' ' + btn(v.active ? 'Inactivar' : 'Activar', 'toggleVariant', v.id) : ''}</div>`
      : '<div class="empty">Este producto aún no tiene presentaciones.</div>'}
    ${edit ? `<p>${btn('Agregar presentación', 'newVariant', p.id, 'primary')}</p>` : ''}`;
}

const allowed = m => role === 'super' || db.perms[role].includes(m);
function render() {
  if (!allowed(view)) view = 'dashboard';
  $('#nav').innerHTML = Object.entries(MODULES).filter(([m]) => allowed(m))
    .map(([m, [t, icon]]) => `<a href="#" data-act="go" data-id="${m}" class="${m === view ? 'on' : ''}"><i data-lucide="${icon}"></i>${t}</a>`).join('');
  $('#view').innerHTML = `<h1>${MODULES[view][0]}</h1>` + views[view]();
  results();
  window.lucide?.createIcons();
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('show'), 2200);
}
function done(msg) { save(); render(); if (open) panel(); toast(msg); }

/* ---------- Formularios ---------- */
/* fields: [nombre, etiqueta, valor, opciones?]. submit devuelve un texto si hay error. */
function form(title, fields, submit) {
  const d = $('#dialog');
  d.innerHTML = `<form novalidate><h2>${title}</h2>${fields.map(([n, l, v, opts]) => `<label class="field">${l}${opts
    ? `<select name="${n}">${options(opts, v)}</select>` : `<input name="${n}" value="${esc(v)}">`}</label>`).join('')}
    <div class="error"></div><button class="btn primary">Guardar</button> <button type="button" class="btn" data-act="cancel">Cancelar</button></form>`;
  d.firstChild.onsubmit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    Object.keys(data).forEach(k => data[k] = data[k].trim());
    const error = Object.values(data).some(x => !x) ? 'Completa todos los campos.' : submit(data);
    if (error) return d.querySelector('.error').textContent = error;
    d.close(); done('Cambios guardados');
  };
  d.showModal();
}
function editProduct(id) {
  const p = product(id);
  if (!db.categories.length) return toast('Primero crea una categoría');
  form(p ? 'Editar producto' : 'Nuevo producto', [['code','Código',p?.code], ['name','Nombre',p?.name],
    ['cat','Categoría',p?.cat, db.categories.map(c => [c.id, c.name])], ['desc','Descripción',p?.desc], ['keys','Palabras clave',p?.keys]], data => {
    if (db.products.some(x => x !== p && same(x.code, data.code))) return 'Ese código ya existe.';
    if (p) Object.assign(p, data); else db.products.push({id:uid(), active:true, ...data});
  });
}
function editVariant(v, pid) {
  form(v ? 'Editar presentación' : 'Nueva presentación', [['sku','SKU',v?.sku], ['name','Presentación',v?.name], ['price','Precio (S/)',v?.price.toFixed(2)]], data => {
    const price = Math.round(Number(data.price.replace(',', '.')) * 100) / 100;
    if (!(price > 0) || !isFinite(price)) return 'Ingresa un precio mayor que 0.';
    if (db.presentations.some(x => x !== v && same(x.sku, data.sku))) return 'Ese SKU ya existe.';
    const now = new Date().toISOString();
    if (!v) return void db.presentations.push({id:uid(), pid, sku:data.sku, name:data.name, price, active:true, updated:now});
    if (price !== v.price) {
      db.history.push({id:uid(), vid:v.id, old:v.price, price, date:now, user:ROLES[role] + ' (demo)'});
      v.updated = now;
    }
    Object.assign(v, {sku:data.sku, name:data.name, price});
  });
}

/* ---------- Reportes CSV ---------- */
function report(type) {
  const reports = {
    catalog:['catalogo', ['Código','Producto','Categoría','Descripción','Estado','Presentaciones'],
      db.products.map(p => [p.code, p.name, category(p.cat), p.desc, p.active ? 'Activo' : 'Inactivo', variants(p.id).map(v => v.name).join(' / ')])],
    prices:['precios-vigentes', ['Producto','SKU','Presentación','Precio','Moneda','Actualizado'],
      priceRows().filter(r => r.on).map(r => [r.product, r.sku, r.name, r.price.toFixed(2), 'PEN', date(r.updated)])],
    history:['historial', ['Producto','SKU','Presentación','Anterior','Nuevo','Variación %','Fecha','Usuario'],
      historyRows().map(h => [h.product, h.sku, h.pres, h.old.toFixed(2), h.price.toFixed(2), h.pct.toFixed(1), date(h.date), h.user])]
  };
  const [name, head, rows] = reports[type];
  // Neutraliza textos que Excel podría interpretar como fórmulas
  const cell = x => { let s = String(x); if (/^[=+@]|^-(?!\d)/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'}));
  a.download = name + '.csv'; a.click();
  URL.revokeObjectURL(a.href);
  toast('Reporte descargado');
}
function copyText(text) {
  const fallback = () => {
    const t = document.createElement('textarea');
    t.value = text; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove();
    toast(ok ? 'Copiado: ' + text : 'No se pudo copiar');
  };
  navigator.clipboard ? navigator.clipboard.writeText(text).then(() => toast('Copiado: ' + text), fallback) : fallback();
}

/* ---------- Eventos ---------- */
const actions = {
  go: id => { view = id; filters = {}; open = null; panel(); $('#menu').classList.remove('open'); render(); },
  menu: () => $('#menu').classList.toggle('open'),
  grid: () => { grid = true; render(); }, list: () => { grid = false; render(); },
  sort: key => { sort = {key, dir: sort.key === key ? -sort.dir : 1}; results(); },
  detail: id => { open = id; panel(); }, pick: id => panel(id), close: () => { open = null; panel(); },
  cancel: () => $('#dialog').close(), copy: copyText, report,
  editProduct, newVariant: pid => editVariant(null, pid),
  editVariant: id => editVariant(db.presentations.find(v => v.id === id)),
  toggleProduct: id => { const p = product(id); p.active = !p.active; done('Estado actualizado'); },
  toggleVariant: id => { const v = db.presentations.find(x => x.id === id); v.active = !v.active; save(); render(); panel(id); toast('Estado actualizado'); },
  editCategory: id => {
    const c = db.categories.find(x => x.id === id);
    form(c ? 'Editar categoría' : 'Nueva categoría', [['name','Nombre',c?.name]], ({name}) => {
      if (db.categories.some(x => x !== c && same(x.name, name))) return 'Esa categoría ya existe.';
      if (c) c.name = name; else db.categories.push({id:uid(), name});
    });
  },
  deleteCategory: id => {
    if (db.products.some(p => p.cat === id)) return toast('No se puede eliminar: tiene productos');
    if (confirm('¿Eliminar esta categoría?')) { db.categories = db.categories.filter(c => c.id !== id); done('Categoría eliminada'); }
  },
  editUser: id => {
    const u = db.users.find(x => x.id === id);
    form(u ? 'Editar usuario' : 'Nuevo usuario', [['name','Nombre',u?.name], ['role','Rol',u?.role || 'trabajador', Object.entries(ROLES)]], data => {
      if (u) Object.assign(u, data); else db.users.push({id:uid(), ...data});
    });
  },
  deleteUser: id => { if (confirm('¿Eliminar este usuario?')) { db.users = db.users.filter(u => u.id !== id); done('Usuario eliminado'); } },
  reset: () => { if (confirm('¿Restaurar los datos iniciales? Se perderán los cambios y comentarios.')) { db = seed(); open = null; panel(); done('Datos restaurados'); } }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  e.preventDefault();
  actions[el.dataset.act](el.dataset.id);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') actions.close();
  if (e.key === 'Enter' && e.target.dataset.act === 'sort') actions.sort(e.target.dataset.id);
});
document.addEventListener('input', e => {
  const key = e.target.dataset.filter;
  if (key) { filters[key] = e.target.value; results(); }
});
document.addEventListener('change', e => {
  const {perm} = e.target.dataset;
  if (perm) {
    db.perms[perm] = e.target.checked ? [...db.perms[perm], e.target.value] : db.perms[perm].filter(m => m !== e.target.value);
    save(); toast('Permisos actualizados');
  }
  if (e.target.id === 'role') { role = e.target.value; open = null; panel(); render(); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'comment') return;
  e.preventDefault();
  const {name, text} = e.target.elements;
  if (!name.value.trim() || !text.value.trim()) return e.target.querySelector('.error').textContent = 'Completa tu nombre y tu comentario.';
  db.comments.push({id:uid(), name:name.value.trim(), text:text.value.trim(), date:new Date().toISOString()});
  save(); e.target.reset(); e.target.querySelector('.error').textContent = '';
  toast('¡Gracias! Tu comentario fue enviado');
});
render();
