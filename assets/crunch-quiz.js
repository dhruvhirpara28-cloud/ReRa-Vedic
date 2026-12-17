import { Component } from '@theme/component';

class CrunchQuiz extends Component {
  #answers = [];

  /** @param {MouseEvent} event */
  answer(event) {
    const button = event.target instanceof Element && event.target.closest('button[data-index]');
    if (!button || button.closest('[data-step]')?.hidden) return;
    this.#answers.push(Number(button.dataset.index));
    this.#showStep();
  }

  back() {
    this.#answers.pop();
    this.#showStep();
  }

  #showStep() {
    const index = this.#answers.length;
    const steps = this.querySelectorAll('[data-step]');
    const result = this.querySelector('.cr__result');
    this.querySelector('.cr__back').hidden = !index;
    this.querySelector('progress').value = Math.min(index + 1, steps.length);
    steps.forEach((step, i) => { step.hidden = i !== index; });
    result.hidden = index < steps.length;
    if (result.hidden) {
      steps[index].querySelector('legend').focus();
      return;
    }

    // The first choice sets the serving tip. Soy and sesame require an explicit yes.
    const [moment, taste, serving, texture, soyAndSesame] = this.#answers;
    const match = soyAndSesame === 0 && taste + serving + texture >= 2 ? 1 : 0;
    result.querySelectorAll('.cr__match').forEach((card, i) => {
      card.hidden = i !== match;
      card.querySelectorAll('.cr__tip').forEach((tip, j) => { tip.hidden = j !== moment; });
      if (!card.hidden) card.focus();
    });
  }
}

if (!customElements.get('crunch-quiz')) customElements.define('crunch-quiz', CrunchQuiz);
