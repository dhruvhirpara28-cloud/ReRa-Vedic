import { Component } from '@theme/component';

class CrunchQuiz extends Component {
  #answers = [];

  /** @param {MouseEvent} event */
  answer(event) {
    const button = event.target instanceof Element && event.target.closest('button[data-index]');
    if (!button || button.closest('[data-step]')?.hidden) return;
    const choice = Number(button.dataset.index);
    if (this.#answers.length === 4) {
      // Each preference gets one vote. Keep the last step intact on browser Back.
      const [moment, taste, serving, texture] = this.#answers;
      const score = Number(moment > 0) + taste + serving + texture + choice;
      window.location.assign(score >= 3 ? this.dataset.seven : this.dataset.five);
      return;
    }
    this.#answers.push(choice);
    this.#showStep();
  }

  back() {
    this.#answers.pop();
    this.#showStep();
  }

  #showStep() {
    const index = this.#answers.length;
    const steps = this.querySelectorAll('[data-step]');
    this.querySelector('.cr__back').hidden = !index;
    this.querySelector('progress').value = index + 1;
    steps.forEach((step, i) => { step.hidden = i !== index; });

    steps[index].querySelector('legend').focus({ preventScroll: true });
  }
}

if (!customElements.get('crunch-quiz')) customElements.define('crunch-quiz', CrunchQuiz);
