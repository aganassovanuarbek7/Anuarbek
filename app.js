'use strict';

const STORAGE_KEY = 'biot_rows';

const TRAINING_FIELDS = [
  { key: 'biot',   label: 'БиОТ',                techOnly: false },
  { key: 'ptm',    label: 'ПТМ',                 techOnly: false },
  { key: 'electro',label: 'Электробезопасность', techOnly: true  },
  { key: 'height', label: 'Работа на высоте',    techOnly: true  },
  { key: 'sling',  label: 'Стропальщик',         techOnly: true  },
  { key: 'ind',    label: 'Пром. безопасность',  techOnly: true  },
];

let rows = load();

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultRows(); }
  catch { return defaultRows(); }
}

function defaultRows() {
  return Array.from({ length: 30 }, (_, i) => ({
    id: i + 1,
    region: '', dept: '', type: '', position: '', name: '', phone: '',
    biot: false, ptm: false, electro: false, height: false, sling: false, ind: false,
  }));
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

function isTech(row) { return row.type === 'ТЕХНИЧЕСКИЙ'; }

function render() {
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';
  rows.forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><input type="text" value="${esc(row.region)}"   data-id="${row.id}" data-field="region"   placeholder="Регион" /></td>
      <td><input type="text" value="${esc(row.dept)}"     data-id="${row.id}" data-field="dept"     placeholder="Подразделение" /></td>
      <td>
        <select data-id="${row.id}" data-field="type">
          <option value="">—</option>
          <option value="ОФИСНЫЙ"    ${row.type === 'ОФИСНЫЙ'    ? 'selected' : ''}>ОФИСНЫЙ</option>
          <option value="ТЕХНИЧЕСКИЙ"${row.type === 'ТЕХНИЧЕСКИЙ' ? 'selected' : ''}>ТЕХНИЧЕСКИЙ</option>
        </select>
      </td>
      <td><input type="text" value="${esc(row.position)}" data-id="${row.id}" data-field="position" placeholder="Должность" /></td>
      <td><input type="text" value="${esc(row.name)}"     data-id="${row.id}" data-field="name"     placeholder="ФИО" /></td>
      <td><input type="text" value="${esc(row.phone)}"    data-id="${row.id}" data-field="phone"    placeholder="+7..." /></td>
      ${TRAINING_FIELDS.map(f => {
        const disabled = f.techOnly && !isTech(row) ? 'disabled' : '';
        const checked  = row[f.key] ? 'checked' : '';
        return `<td><input type="checkbox" ${checked} ${disabled} data-id="${row.id}" data-field="${f.key}" /></td>`;
      }).join('')}
      <td><button class="btn-icon" data-delete="${row.id}" title="Удалить">✕</button></td>
    `;
    tbody.appendChild(tr);
  });
}

function esc(v) { return String(v ?? '').replace(/"/g, '&quot;'); }

document.getElementById('tableBody').addEventListener('change', e => {
  const el = e.target;
  const id = Number(el.dataset.id);
  const field = el.dataset.field;
  if (!field) return;
  const row = rows.find(r => r.id === id);
  if (!row) return;

  if (el.type === 'checkbox') {
    row[field] = el.checked;
  } else {
    row[field] = el.value;
    if (field === 'type') {
      // disable tech-only checkboxes for office workers
      if (el.value !== 'ТЕХНИЧЕСКИЙ') {
        TRAINING_FIELDS.filter(f => f.techOnly).forEach(f => { row[f.key] = false; });
      }
      render();
    }
  }
  save();
});

document.getElementById('tableBody').addEventListener('click', e => {
  const id = Number(e.target.dataset.delete);
  if (!id) return;
  if (!confirm('Удалить эту строку?')) return;
  rows = rows.filter(r => r.id !== id);
  rows.forEach((r, i) => { r.id = i + 1; });
  save();
  render();
});

document.getElementById('addRowBtn').addEventListener('click', () => {
  const nextId = rows.length ? Math.max(...rows.map(r => r.id)) + 1 : 1;
  rows.push({
    id: nextId, region: '', dept: '', type: '', position: '', name: '', phone: '',
    biot: false, ptm: false, electro: false, height: false, sling: false, ind: false,
  });
  save();
  render();
  document.getElementById('tableBody').lastElementChild
    ?.querySelector('input[type="text"]')?.focus();
});

document.getElementById('clearBtn').addEventListener('click', () => {
  if (!confirm('Очистить все данные?')) return;
  rows = defaultRows();
  save();
  render();
});

document.getElementById('exportBtn').addEventListener('click', () => {
  const filled = rows.filter(r => r.name || r.dept || r.position);
  if (!filled.length) { alert('Нет данных для экспорта.'); return; }

  const headers = ['№','Регион','Подразделение','Тип работника','Должность','ФИО','Телефон',
    'БиОТ','ПТМ','Электробезопасность','Работа на высоте','Стропальщик','Пром. безопасность'];
  const csvRows = [headers.join(';')];
  filled.forEach((r, i) => {
    const yes = v => v ? 'Да' : '';
    csvRows.push([
      i + 1, r.region, r.dept, r.type, r.position, r.name, r.phone,
      yes(r.biot), yes(r.ptm), yes(r.electro), yes(r.height), yes(r.sling), yes(r.ind),
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'));
  });

  const blob = new Blob(['﻿' + csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url, download: `biot_zayavka_${new Date().toISOString().slice(0,10)}.csv`,
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

render();
