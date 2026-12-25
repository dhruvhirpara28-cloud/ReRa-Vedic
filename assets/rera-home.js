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
      if (discount) discount.textContent = variant.discount ? variant.discount + '% OFF' : '';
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

/* Copy link button for share bars. */
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-rv-search-atc]')) {
    event.stopPropagation();
    return;
  }
  const button = event.target.closest('[data-rv-copy]');
  if (!button) return;
  const status = button.parentElement && button.parentElement.querySelector('[data-rv-copy-status]');
  const done = () => { if (status) status.textContent = button.dataset.copied || ''; };
  if (navigator.clipboard) navigator.clipboard.writeText(button.dataset.rvCopy).then(done).catch(() => {});
});

/* Direct Add to Cart from predictive search modal cards. */
document.addEventListener('submit', async (event) => {
  const form = event.target instanceof HTMLFormElement && event.target.closest('[data-rv-search-atc]');
  if (!form) return;
  event.stopPropagation();
  const actions = window.Shopify && window.Shopify.actions;
  if (!actions || typeof actions.updateCart !== 'function') return;
  event.preventDefault();
  const id = form.querySelector('input[name="id"]')?.value;
  const btn = form.querySelector('button[type="submit"]');
  const label = form.querySelector('[data-rv-search-atc-label]');
  if (!id || !btn || btn.disabled) return;
  const originalText = label ? label.textContent : '';
  btn.disabled = true;
  if (label) label.textContent = 'Adding…';
  try {
    const result = await actions.updateCart({ lines: [{ merchandiseId: String(id), quantity: 1 }] });
    if (result && result.userErrors && result.userErrors.length) throw new Error(result.userErrors[0].message);
    if (label) label.textContent = 'Added';
    const searchDialog = document.querySelector('#search-modal dialog[open]');
    if (searchDialog && typeof searchDialog.close === 'function') searchDialog.close();
  } catch (err) {
    if (label) label.textContent = originalText || 'Add to cart';
  } finally {
    window.setTimeout(() => {
      btn.disabled = false;
      if (label && originalText) label.textContent = originalText;
    }, 350);
  }
});
