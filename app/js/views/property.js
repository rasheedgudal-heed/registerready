import { h, nextId, downloadBlob } from '../dom.js';
import { api, friendlyError, ApiError } from '../api.js';
import { pageHeading, field, selectField, checkbox, errorSummary, busy, flash, flashNext } from '../ui.js';
import { store, access, reloadProperties } from '../store.js';
import { accessBanner, startCard } from './common.js';
import { addMonths, isISODate, formatDate } from '../dates.js';
import { CERT_LABELS, CERT_ORDER, OCCUPANCY_LABELS, currentCert, isValidPostcode, normalisePostcode, maybeOutsideEngland } from '../model.js';
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, CONTACT_EMAIL } from '../config.js';

const UPLOAD_NOTE = 'Uploading copies is optional: you can just type in the dates. Certificates can include your tenants’ names, so uploaded files are encrypted when we store them, are only used to show back to you, and you can delete them at any time. They are also deleted when you delete the property or your account. Only upload what you need: you can black out tenants’ names before uploading.';

export function propertyView(root, { params, navigate }) {
  const isNew = params.id === 'new';
  const prop = isNew ? null : store.properties.find((p) => p.id === params.id);
  const a = access();

  if (!isNew && !prop) {
    root.replaceChildren(pageHeading('Property not found'),
      h('p', {}, 'We could not find that property. It may have been deleted.'),
      h('p', {}, h('a', { href: '#/' }, 'Back to your properties')));
    return;
  }
  if (a.needsStart) {
    root.replaceChildren(pageHeading(isNew ? 'Add a property' : prop.label || 'Property'),
      startCard(() => propertyView(root, { params, navigate })),
      h('p', {}, h('a', { href: '#/' }, 'Back to your properties')));
    return;
  }
  if (isNew && store.properties.length >= a.limit) {
    root.replaceChildren(pageHeading('Add a property'),
      h('div', { class: 'notice' }, h('strong', { class: 't' }, `Your plan covers up to ${a.limit} properties`),
        h('p', {}, 'Extra properties are £9 a year each. Email ', h('a', { href: `mailto:${CONTACT_EMAIL}` }, CONTACT_EMAIL), ' and we will add them to your plan.')),
      h('p', {}, h('a', { href: '#/' }, 'Back to your properties')));
    return;
  }

  const errBox = h('div', { hidden: true });
  const f = {
    label: field({ label: 'Property name', name: 'label', value: prop?.label, required: true,
      hint: 'A name you will recognise, for example “Flat 2” or “Elm Grove”.', attrs: { maxlength: '80', autocomplete: 'off' } }),
    line1: field({ label: 'Address line 1', name: 'address_line1', value: prop?.address_line1, optional: true, attrs: { autocomplete: 'off', maxlength: '120' } }),
    line2: field({ label: 'Address line 2', name: 'address_line2', value: prop?.address_line2, optional: true, attrs: { autocomplete: 'off', maxlength: '120' } }),
    town: field({ label: 'Town or city', name: 'town', value: prop?.town, optional: true, attrs: { autocomplete: 'off', maxlength: '80' } }),
    postcode: field({ label: 'Postcode', name: 'postcode', value: prop?.postcode, required: true,
      attrs: { autocomplete: 'off', maxlength: '9', spellcheck: 'false', class: 'pc', autocapitalize: 'characters' } }),
    occ: selectField({ label: 'Type of let', name: 'occupancy_type', value: prop?.occupancy_type, optional: true,
      options: [['', 'Choose'], ...Object.entries(OCCUPANCY_LABELS)] }),
    hh: field({ label: 'Number of households living there', name: 'households', type: 'number', value: prop?.households, optional: true,
      attrs: { min: '1', max: '99', inputmode: 'numeric' } }),
  };
  const pcHint = h('p', { class: 'fine', 'aria-live': 'polite' });
  f.postcode.control.addEventListener('blur', () => {
    const v = f.postcode.control.value.trim();
    if (v && isValidPostcode(v)) f.postcode.control.value = normalisePostcode(v);
    pcHint.textContent = v && maybeOutsideEngland(v) ? 'This postcode looks like it is outside England. The new database covers private rented homes in England.' : '';
  });
  const gasNA = checkbox({ label: 'This property has no gas supply or gas appliances', name: 'gas_not_applicable', checked: prop?.gas_not_applicable,
    hint: 'Tick this if a gas safety certificate does not apply, so it is not shown as missing.' });

  const noteId = nextId('upload-note');
  const blocks = CERT_ORDER.map((t) => certBlock(t, prop ? currentCert(prop, t) : null, noteId, () => propertyView(root, { params, navigate })));
  const gasBlock = blocks[0];
  const syncGas = () => { gasBlock.el.hidden = gasNA.control.checked && !gasBlock.cert; };
  gasNA.control.addEventListener('change', syncGas); syncGas();

  const saveBtn = h('button', { class: 'btn btn-primary', type: 'submit' }, isNew ? 'Save property' : 'Save changes');
  const form = h('form', { class: 'f', novalidate: true },
    errBox,
    h('fieldset', {}, h('legend', {}, 'Property details'),
      f.label, f.line1, f.line2, f.town, f.postcode, pcHint,
      h('p', { class: 'fine' }, 'The address appears on your data sheet. The next two questions are optional and may help when you fill in the official form.'),
      f.occ, f.hh, gasNA),
    h('h2', {}, 'Certificates'),
    h('p', { class: 'notice', id: noteId }, UPLOAD_NOTE),
    blocks.map((b) => b.el),
    h('div', { class: 'actions' }, saveBtn, h('a', { class: 'btn btn-secondary', href: '#/' }, 'Cancel')),
  );

  form.addEventListener('submit', busy(saveBtn, async () => {
    const errors = [];
    const v = (x) => x.control.value.trim();
    const set = (fld, msg) => { fld.setError(msg); if (msg) errors.push([fld.control, msg]); };
    set(f.label, v(f.label) ? '' : 'Enter a name for the property');
    set(f.postcode, !v(f.postcode) ? 'Enter the postcode' : (isValidPostcode(v(f.postcode)) ? '' : 'Enter a real UK postcode, like B14 7SA'));
    const hh = v(f.hh);
    set(f.hh, hh && !(/^\d+$/.test(hh) && +hh >= 1 && +hh <= 99) ? 'Number of households must be a whole number between 1 and 99' : '');
    for (const b of blocks) if (!b.el.hidden) errors.push(...b.validate());
    errorSummary(errBox, errors);
    if (errors.length) return;

    const payload = {
      label: v(f.label), address_line1: v(f.line1), address_line2: v(f.line2), town: v(f.town),
      postcode: normalisePostcode(v(f.postcode)), occupancy_type: f.occ.control.value || null,
      households: hh ? Number(hh) : null, gas_not_applicable: gasNA.control.checked,
    };
    let saved = prop;
    try {
      saved = isNew ? await api.createProperty(payload) : await api.updateProperty(prop.id, payload);
      for (const b of blocks) if (!b.el.hidden) await b.save(saved.id);
      await reloadProperties();
      flashNext(`Saved ${payload.label}.`);
      navigate('#/');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      if (isNew && saved) {
        // The property exists now; continue on its edit page so a retry does not create a duplicate.
        await reloadProperties().catch(() => {});
        flashNext(`${payload.label} was saved, but not everything: ${friendlyError(err)} Check the certificates and save again.`, 'error');
        navigate(`#/property/${encodeURIComponent(saved.id)}`, true);
      } else {
        flash(friendlyError(err), 'error');
      }
    }
  }, 'Saving…'));

  const kids = [pageHeading(isNew ? 'Add a property' : `Edit ${prop.label}`)];
  if (isNew) kids.push(accessBanner());
  kids.push(form);
  if (!isNew) {
    const delBtn = h('button', { class: 'btn btn-danger', type: 'button' }, 'Delete this property');
    delBtn.addEventListener('click', busy(delBtn, async () => {
      if (!window.confirm(`Delete ${prop.label}? This deletes its certificate details and any uploaded copies. You cannot undo this.`)) return;
      try {
        await api.deleteProperty(prop.id);
        await reloadProperties();
        flashNext(`Deleted ${prop.label} and its certificate copies.`);
        navigate('#/');
      } catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
    }, 'Deleting…'));
    kids.push(h('section', { class: 'card danger-zone', 'aria-labelledby': 'del-h' },
      h('h2', { id: 'del-h' }, 'Delete property'),
      h('p', {}, 'Deletes the property, its certificate details and any uploaded copies.'), delBtn));
  }
  root.replaceChildren(...kids.filter(Boolean));
}

function certBlock(type, cert, noteId, rerender) {
  const L = CERT_LABELS[type];
  const issued = field({ label: 'Issue date', type: 'date', name: `${type}-issued`, value: cert?.issued_on, optional: true,
    hint: 'The date the certificate was issued.' });
  const expires = field({ label: type === 'gas' ? 'Expiry date (next check due by)' : 'Expiry date', type: 'date', name: `${type}-expires`, value: cert?.expires_on,
    hint: `When you enter the issue date we suggest ${L.period} later. Change it if your certificate says otherwise.` });
  const ref = field({ label: 'Certificate reference or number', name: `${type}-ref`, value: cert?.reference, optional: true,
    attrs: { maxlength: '60', autocomplete: 'off', spellcheck: 'false' } });
  const file = field({ label: cert?.has_file ? 'Replace the stored copy' : 'Upload a copy', name: `${type}-file`, type: 'file', optional: true,
    hint: 'PDF, JPG or PNG, up to 10 MB.', attrs: { accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png' } });
  file.control.setAttribute('aria-describedby', `${file.control.getAttribute('aria-describedby')} ${noteId}`);
  const suggestMsg = h('p', { class: 'fine', 'aria-live': 'polite' });

  let lastIssued = cert?.issued_on || '';
  issued.control.addEventListener('change', () => {
    const iv = issued.control.value, ev = expires.control.value;
    if (!isISODate(iv)) return;
    const prevSuggestion = isISODate(lastIssued) ? addMonths(lastIssued, L.months) : null;
    if (!ev || ev === prevSuggestion) {
      expires.control.value = addMonths(iv, L.months);
      suggestMsg.textContent = `Expiry date suggested: ${formatDate(expires.control.value)} (${L.period} after the issue date). Check it against your certificate.`;
    }
    lastIssued = iv;
  });

  const fileBox = h('div');
  const renderFileBox = () => {
    fileBox.replaceChildren();
    if (!cert || !cert.has_file) return;
    const view = h('button', { class: 'btn btn-secondary btn-small', type: 'button' }, 'Download copy');
    view.addEventListener('click', busy(view, async () => {
      try { downloadBlob(await api.getFile(cert.id), cert.file_name || `${type}-certificate`); }
      catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
    }, 'Downloading…'));
    const del = h('button', { class: 'btn btn-danger btn-small', type: 'button' }, 'Delete copy');
    del.addEventListener('click', busy(del, async () => {
      if (!window.confirm('Delete the stored copy of this certificate? The dates stay. You cannot undo this.')) return;
      try {
        await api.deleteFile(cert.id);
        cert.has_file = false; cert.file_name = '';
        await reloadProperties();
        renderFileBox();
        flash(`Deleted the stored copy of the ${L.short} certificate.`);
      } catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
    }, 'Deleting…'));
    fileBox.append(h('div', { class: 'filebox' },
      h('p', {}, h('strong', {}, 'Stored copy: '), cert.file_name || 'certificate file', ' (encrypted)'),
      h('div', { class: 'actions inline' }, view, del)));
  };
  renderFileBox();

  let removeBtn = null;
  if (cert) {
    removeBtn = h('button', { class: 'btn-link', type: 'button' }, `Remove this ${L.short} certificate`);
    removeBtn.addEventListener('click', busy(removeBtn, async () => {
      if (!window.confirm(`Remove the ${L.short} certificate details${cert.has_file ? ' and its stored copy' : ''}? You cannot undo this.`)) return;
      try {
        await api.deleteCert(cert.id);
        await reloadProperties();
        rerender();
        flash(`Removed the ${L.short} certificate.`);
      } catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
    }));
  }

  const el = h('fieldset', { class: 'cert', dataset: { type } },
    h('legend', {}, L.long),
    h('div', { class: 'row2' }, issued, expires), suggestMsg, ref, fileBox, file, removeBtn);

  const val = () => ({ issued_on: issued.control.value, expires_on: expires.control.value, reference: ref.control.value.trim() });
  return {
    el, cert,
    validate() {
      const errs = [];
      const d = val();
      const pick = file.control.files[0];
      [issued, expires, file].forEach((x) => x.setError(''));
      const any = d.issued_on || d.expires_on || d.reference || pick;
      if (issued.control.validity.badInput || (d.issued_on && !isISODate(d.issued_on))) { issued.setError(`Enter a real issue date for the ${L.short}`); errs.push([issued.control, `Enter a real issue date for the ${L.short}`]); }
      if (expires.control.validity.badInput || (d.expires_on && !isISODate(d.expires_on))) { expires.setError(`Enter a real expiry date for the ${L.short}`); errs.push([expires.control, `Enter a real expiry date for the ${L.short}`]); }
      else if (any && !d.expires_on) {
        const m = cert ? `Enter the ${L.short} expiry date, or use “Remove this certificate”` : `Enter the ${L.short} expiry date, or leave this certificate blank`;
        expires.setError(m); errs.push([expires.control, m]);
      } else if (d.issued_on && d.expires_on && d.expires_on <= d.issued_on) {
        const m = `The ${L.short} expiry date must be after its issue date`;
        expires.setError(m); errs.push([expires.control, m]);
      }
      if (pick) {
        let m = '';
        if (!ALLOWED_UPLOAD_TYPES.includes(pick.type)) m = `The ${L.short} file must be a PDF, JPG or PNG`;
        else if (pick.size > MAX_UPLOAD_BYTES) m = `The ${L.short} file must be 10 MB or smaller`;
        else if (pick.size === 0) m = `The ${L.short} file is empty`;
        if (m) { file.setError(m); errs.push([file.control, m]); }
      }
      return errs;
    },
    async save(propertyId) {
      const d = val();
      const pick = file.control.files[0];
      const body = { type, issued_on: d.issued_on || null, expires_on: d.expires_on || null, reference: d.reference || null };
      let certId = cert?.id;
      if (cert) {
        const changed = (cert.issued_on || '') !== d.issued_on || (cert.expires_on || '') !== d.expires_on || (cert.reference || '') !== d.reference;
        if (changed) await api.updateCert(cert.id, body);
      } else if (d.expires_on) {
        certId = (await api.createCert(propertyId, body)).id;
      }
      if (pick && certId) await api.uploadFile(certId, pick);
    },
  };
}
