import { Component } from '@theme/component';

/** @extends {Component<{track?: HTMLElement, controls?: HTMLElement, back?: HTMLButtonElement, forward?: HTMLButtonElement}>} */
class ReviewRail extends Component {
  #observer = new ResizeObserver(() => this.#sync());
  #events = new AbortController();

  connectedCallback() {
    super.connectedCallback();
    this.#watch();
  }

  updatedCallback() {
    super.updatedCallback();
    this.#watch();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
    this.#events.abort();
  }

  #watch() {
    this.#observer.disconnect();
    this.#events.abort();
    this.#events = new AbortController();
    const { track, controls } = this.refs;
    if (!track || !controls) return;
    track.dataset.enhanced = '';
    this.#observer.observe(track);
    track.addEventListener('scroll', () => this.#sync(), { signal: this.#events.signal });
    this.#sync();
  }

  #sync() {
    const { track, controls, back, forward } = this.refs;
    if (!track || !controls || !back || !forward) return;
    const end = track.scrollWidth - track.clientWidth;
    controls.hidden = end < 2;
    back.disabled = Math.abs(track.scrollLeft) < 2;
    forward.disabled = Math.abs(track.scrollLeft) >= end - 2;
  }

  /** @param {number} step */
  #move(step) {
    const track = this.refs.track;
    if (!track || track.children.length < 2) return;
    const [first, second] = track.children;
    track.scrollBy({ left: step * (second.getBoundingClientRect().left - first.getBoundingClientRect().left) });
  }

  /** Show the preceding review. */
  previous() { this.#move(-1); }
  /** Show the following review. */
  next() { this.#move(1); }
}

if (!customElements.get('rv-review-rail')) customElements.define('rv-review-rail', ReviewRail);
