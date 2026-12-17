/**
 * RERA homepage behaviour: product card variant selection + quick add.
 * Uses the theme's Shopify.actions.updateCart so the existing cart drawer and cart count update.
 */
(() => {
  if (customElements.get('rv-product-card')) return;

  class RvProductCard extends HTMLElement {
    connectedCallback() {
      const data = this.querySelector('script[type="application/json"]');
      if (!data) return;
      try {
        this.product = JSON.parse(data.textContent);
      } catch (e) {
        return;
      }
      this.strings = this.product.strings || {};
      this.button = this.querySelector('[data-rv-add]');
      this.idInput = this.querySelector('[data-rv-variant-id]');
      this.status = this.querySelector('[data-rv-status]');
      this.addEventListener('change', (event) => {
        if (event.target.matches('[data-rv-option]')) this.update();
      });
      this.querySelector('form')?.addEventListener('submit', (event) => this.add(event));
      this.update();
    }

    selectedOptions() {
      return [...this.querySelectorAll('[data-rv-option-group]')].map((group) => {
        const checked = group.querySelector('[data-rv-option]:checked');
        return checked ? checked.value : null;
      });
    }

    update() {
      const selected = this.selectedOptions();
      const id = this.querySelector('input[name="id"]:checked')?.value || (!selected.length && this.idInput?.value);
      const variant = id ? this.product.variants.find((v) => String(v.id) === id) : this.product.variants.find((v) => v.options.every((value, i) => selected[i] == null || selected[i] === value));
      this.variant = variant;
      if (!variant) {
        this.setButton(false, this.strings.unavailable);
        return;
      }
      if (this.idInput) this.idInput.value = variant.id;
      const now = this.querySelector('[data-rv-price]');
      const was = this.querySelector('[data-rv-compare]');
      const weight = this.querySelector('[data-rv-weight]');
      if (now) now.textContent = variant.price;
      if (was) was.textContent = variant.compare || '';
      if (weight && variant.weight) weight.textContent = variant.weight;
      const discount = this.querySelector('[data-rv-discount]');
      if (discount) discount.textContent = variant.discount ? '−' + variant.discount + '%' : '';
      const sale = this.querySelector('[data-rv-sale]');
      if (sale) sale.hidden = !variant.compare;
      const sold = this.querySelector('[data-rv-soldout]');
      if (sold) sold.hidden = variant.available;
      // Mark option values that never lead to an available variant with the current other choices.
      this.querySelectorAll('[data-rv-option-group]').forEach((group, gi) => {
        group.querySelectorAll('[data-rv-option]').forEach((input) => {
          const ok = this.product.variants.some(
            (v) => v.available && v.options[gi] === input.value && v.options.every((val, i) => i === gi || selected[i] == null || selected[i] === val)
          );
          input.toggleAttribute('data-unavailable', !ok);
        });
      });
      this.setButton(variant.available, variant.available ? this.strings.add : this.strings.soldOut);
    }

    setButton(enabled, label) {
      if (!this.button) return;
      this.button.disabled = !enabled;
      const text = this.button.querySelector('[data-rv-label]');
      if (text && label) text.textContent = label;
    }

    announce(text) {
      if (!this.status) return;
      this.status.textContent = '';
      requestAnimationFrame(() => {
        this.status.textContent = text;
      });
    }

    async add(event) {
      if (!this.variant || !this.variant.available) {
        event.preventDefault();
        return;
      }
      const actions = window.Shopify && window.Shopify.actions;
      if (!actions || typeof actions.updateCart !== 'function') return; // native form post to /cart/add
      event.preventDefault();
      this.setAttribute('aria-busy', 'true');
      this.setButton(false, this.strings.adding);
      try {
        const result = await actions.updateCart({ lines: [{ merchandiseId: String(this.variant.id), quantity: 1 }] });
        if (result && result.userErrors && result.userErrors.length) throw new Error(result.userErrors[0].message);
        this.announce(this.strings.added);
      } catch (error) {
        this.announce(this.strings.error);
      } finally {
        this.removeAttribute('aria-busy');
        this.update();
      }
    }
  }

  customElements.define('rv-product-card', RvProductCard);
})();

/* Recently viewed products (browser storage only). */
if (!customElements.get('rv-recently-viewed')) {
  customElements.define('rv-recently-viewed', class extends HTMLElement {
    connectedCallback() {
      const key = 'rv-recent-products';
      let items = [];
      try { items = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { items = []; }
      if (!Array.isArray(items)) items = [];
      const current = this.dataset.current || '';
      const dataEl = this.querySelector('[data-rv-recent-product]');
      if (dataEl) {
        try {
          const item = JSON.parse(dataEl.textContent);
          items = [item, ...items.filter((i) => i && i.handle !== item.handle)].slice(0, 12);
          localStorage.setItem(key, JSON.stringify(items));
        } catch (e) { /* storage unavailable */ }
      }
      const limit = parseInt(this.dataset.limit, 10) || 4;
      const show = items.filter((i) => i && i.handle && i.handle !== current).slice(0, limit);
      const list = this.querySelector('[data-rv-recent-list]');
      if (!list || show.length === 0) return;
      const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      list.innerHTML = show.map((i) => `
        <li><a class="rv-recent__card" href="${esc(i.url)}">
          <div class="rv-recent__media">${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.alt)}" loading="lazy" width="600" height="750">` : ''}</div>
          <h3 class="rv-recent__title">${esc(i.title)}</h3>
          <p class="rv-recent__price">${esc(i.price)}${i.compare ? `<s>${esc(i.compare)}</s>` : ''}</p>
        </a></li>`).join('');
      this.hidden = false;
    }
  });
}

/* Copy link button for share bars. */
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-rv-copy]');
  if (!button) return;
  const status = button.parentElement && button.parentElement.querySelector('[data-rv-copy-status]');
  const done = () => { if (status) status.textContent = button.dataset.copied || ''; };
  if (navigator.clipboard) navigator.clipboard.writeText(button.dataset.rvCopy).then(done).catch(() => {});
});
