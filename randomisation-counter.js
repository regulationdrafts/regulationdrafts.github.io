// Drafts and Wheel share this counter. Edit the milestones and repeated 16s here
// to update both pages. Each draft and each wheel keeps its own numeric count.
class RandomisationCounter {
    static milestones = {
        6: "baker's regulation",
        69: 'nice',
        98: 'summer of 98',
        420: 'blaze it'
    };

    constructor(element) {
        this.element = element;
        this.count = 0;
    }

    increment() {
        this.count++;
        this.render();
    }

    render() {
        const { element, count } = this;
        element.title = `${count} randomisations`;
        if (count >= 17 && count <= 20) {
            const actual = document.createElement('span');
            actual.style.opacity = '0.7';
            actual.textContent = `(${count})`;
            element.replaceChildren('16 ', actual);
        } else {
            element.textContent = RandomisationCounter.milestones[count] ?? count;
        }
    }
}
