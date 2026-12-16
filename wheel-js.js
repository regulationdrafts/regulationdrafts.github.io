const tabs = document.querySelector('#tabs');
const editorTabs = document.querySelectorAll('.editor-tabs [role="tab"]');
const deleteWheel = document.querySelector('#delete-wheel');
const entry = document.querySelector('#entry');
const addNames = document.querySelector('#add-names');
const nicknameButton = document.querySelector('#use-nicknames');
const bakersButton = document.querySelector('#bakers');
const regulationMode = document.querySelector('input[value="regulation"]');
const useNameColors = document.querySelector('#use-name-colors');
const links = document.querySelector('#links');
const shuffle = document.querySelector('#shuffle');
const counterDisplay = document.querySelector('#clickCounter');
const wheelButton = document.querySelector('#wheel');
const spinButton = document.querySelector('#spin');
const spinLabel = spinButton.querySelector('span');
const sounds = new WheelSounds(document.querySelector('#sound-toggle'));
const selection = document.querySelector('#selection');
const result = document.querySelector('#result');
const ctx = document.querySelector('canvas').getContext('2d');

function showEditorTab(selected) {
    for (const tab of editorTabs) {
        tab.setAttribute('aria-selected', tab === selected);
        tab.tabIndex = tab === selected ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== selected;
    }
}

for (const tab of editorTabs) {
    tab.onclick = () => showEditorTab(tab);
    tab.onkeydown = event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const other = tab === editorTabs[0] ? editorTabs[1] : editorTabs[0];
        showEditorTab(other);
        other.focus();
    };
}

function makeWheel(number) {
    return {
        number, name: `wheel ${number}`, items: [], text: '', nicknames: false,
        counter: new RandomisationCounter(counterDisplay)
    };
}

// Checkbox links reference the wheel itself, even before its tab is opened.
let active = makeWheel(1);
const wheels = [active];
let nextWheel = makeWheel(2);
let pendingSwitch;
const isText = item => typeof item === 'string';
function label(item) {
    if (!isText(item)) return `go to ${item.name}`;
    return active.nicknames ? regulationMember(item)?.nickname ?? item : item;
}

function displayEntries() {
    entry.value = active.nicknames ? active.text.split('\n').map(label).join('\n') : active.text;
}

const colors = ['#ff736b', '#ffd05c', '#52d6a6', '#65b4ff', '#b097ff', '#ff90c2', '#ff9956', '#64dce5'];
const swatches = new Map();
let slices = [];

for (const member of regulationMembers) {
    const control = document.createElement('label');
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = member.color;
    picker.oninput = renderItems;
    swatches.set(member, picker);
    control.append(picker, member.name);
    document.querySelector('#swatches').append(control);
}

useNameColors.onchange = renderItems;
document.querySelector('#reset-colors').onclick = () => {
    for (const [member, picker] of swatches) picker.value = member.color;
    useNameColors.checked = false;
    renderItems();
};

function sliceColors(item, index) {
    const picker = swatches.get(regulationMember(item));
    let fill = colors[index % colors.length];
    if (regulationMode.checked) fill = index % 2 ? '#000000' : '#ffffff';
    if (picker && (!regulationMode.checked || useNameColors.checked)) fill = picker.value;

    // Keep labels readable even when a custom swatch is very dark.
    const [r, g, b] = fill.slice(1).match(/../g).map(hex => parseInt(hex, 16));
    const dark = 0.299 * r + 0.587 * g + 0.114 * b < 125;
    return { fill, text: dark ? '#fff' : '#101010', result: dark ? '#fff' : fill };
}

function destination(item) {
    if (!isText(item)) return item.number;
    const match = item.match(/^go\s+to\s+(?:wheel\s*#?(\d+)|#?(\d+)\s*wheel|#(\d+))$/i);
    if (!match) return;
    const number = Number(match[1] || match[2] || match[3]);
    if (Number.isSafeInteger(number) && number > 0 && number !== active.number) return number;
}

function openWheel(number) {
    let wheel = wheels.find(other => other.number === number);
    if (!wheel) {
        wheel = number === nextWheel.number ? nextWheel : makeWheel(number);
        wheels.push(wheel);
        // A jump to wheel 5 should leave 2, 3 and 4 available for later.
        while (wheels.some(other => other.number === nextWheel.number)) {
            nextWheel = makeWheel(nextWheel.number + 1);
        }
    }
    selectWheel(wheel);
    if (!wheel.items.length) entry.focus();
}

function selectWheel(wheel) {
    active = wheel;
    showEditorTab(editorTabs[0]);
    active.counter.render();
    displayEntries();
    deleteWheel.hidden = wheels.length === 1;
    tabs.replaceChildren();
    links.replaceChildren();

    for (const other of [...wheels, nextWheel]) {
        if (other === active) {
            tabs.append(activeTab());
            continue;
        }

        if (other !== nextWheel) {
            const tab = document.createElement('button');
            const name = document.createElement('span');
            name.textContent = other.name;
            tab.append(name);
            tab.title = other.name;
            tab.onclick = () => selectWheel(other);
            tabs.append(tab);
        }

        const option = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = other.number;
        checkbox.onchange = () => {
            if (checkbox.checked) active.items.push(other);
            else active.items.splice(active.items.indexOf(other), 1);
            updateItems();
        };
        option.append(checkbox, label(other));
        if (other === nextWheel) {
            const hint = document.createElement('small');
            hint.textContent = 'create on spin';
            option.append(hint);
        }
        links.append(option);
    }

    tabs.querySelector('.active-tab').scrollIntoView({ block: 'nearest', inline: 'nearest' });
    renderItems();
}

function activeTab() {
    const tab = document.querySelector('#active-tab').content.firstElementChild.cloneNode(true);
    const name = tab.querySelector('span');
    const button = tab.querySelector('button');
    const input = tab.querySelector('input');
    name.textContent = active.name;
    button.setAttribute('aria-current', 'true');
    button.onclick = () => {
        button.hidden = true;
        input.hidden = false;
        input.value = active.name;
        input.select();
    };
    input.onkeydown = event => {
        if (event.key === 'Escape') input.value = active.name;
        if (event.key === 'Enter' || event.key === 'Escape') input.blur();
    };
    input.onblur = () => {
        active.name = input.value.trim() || active.name;
        name.textContent = active.name;
        input.hidden = true;
        button.hidden = false;
    };
    return tab;
}

document.querySelector('#add-wheel').onclick = () => openWheel(nextWheel.number);

deleteWheel.onclick = () => {
    if (!confirm(`Delete ${active.name} and its links?`)) return;
    const index = wheels.indexOf(active);
    wheels.splice(index, 1);
    for (const wheel of wheels) {
        if (wheel.items.includes(active)) {
            wheel.items.splice(wheel.items.indexOf(active), 1);
            wheel.landing = null;
        }
    }
    selectWheel(wheels[index] || wheels[index - 1]);
};

function setEntries(text) {
    active.text = text;
    const items = active.text.split('\n').map(line => line.trim()).filter(Boolean);
    // Keep checked wheel links in their shuffled positions, outside the text box.
    active.items.forEach((item, index) => {
        if (!isText(item) && !items.some(line => destination(line) === item.number)) {
            items.splice(index, 0, item);
        }
    });
    active.items = items;
    updateItems();
}

entry.oninput = () => {
    // Store real names so toggling, shuffling and removing a winner stay reversible.
    const text = active.nicknames
        ? entry.value.split('\n').map(line => regulationMember(line)?.name ?? line).join('\n')
        : entry.value;
    setEntries(text);
};
entry.onblur = displayEntries;

nicknameButton.onclick = () => {
    active.nicknames = !active.nicknames;
    displayEntries();
    renderItems();
};

const isBakersName = item => isText(item) && item.trim().toLowerCase() === bakersName.toLowerCase();
bakersButton.onclick = () => {
    const lines = active.text.split('\n');
    const index = lines.findIndex(isBakersName);
    if (index === -1) appendNames([bakersName]);
    else {
        lines.splice(index, 1);
        setEntries(lines.join('\n'));
        displayEntries();
    }
};

function missingNames() {
    const existing = new Set(active.items.map(regulationMember));
    return regulationMembers.filter(member => !existing.has(member)).map(member => member.name);
}

function appendNames(names) {
    setEntries([active.text.trimEnd(), ...names].filter(Boolean).join('\n'));
    displayEntries();
    entry.scrollTop = entry.scrollHeight;
}

addNames.onclick = () => appendNames(missingNames());

document.querySelector('.modes').onchange = renderItems;

shuffle.onclick = () => {
    active.counter.increment();
    const items = active.items;
    const previous = items.slice();
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    if (items.every((item, i) => item === previous[i])) items.push(items.shift());
    active.text = items.filter(isText).join('\n');
    displayEntries();
    updateItems();
};

selection.onclose = () => {
    clearTimeout(pendingSwitch);
    const index = active.landing.index;
    const item = active.items[index];
    if (selection.returnValue !== 'remove') {
        const number = destination(item);
        if (number) openWheel(number);
        return;
    }

    active.items.splice(index, 1);
    active.landing = null;
    if (!isText(item)) {
        selectWheel(active);
        return;
    }

    // Count only nonblank text lines so duplicate names and wheel links stay intact.
    const target = active.items.slice(0, index).filter(isText).length;
    let lineNumber = 0;
    active.text = active.text.split('\n').filter(line => !line.trim() || lineNumber++ !== target).join('\n');
    displayEntries();
    renderItems();
};

function updateItems() {
    active.landing = null;
    renderItems();
}

function renderItems() {
    const count = active.items.length;
    const typedLinks = new Set(active.items.filter(isText).map(destination));
    for (const checkbox of links.querySelectorAll('input')) {
        const number = Number(checkbox.value);
        checkbox.disabled = typedLinks.has(number);
        checkbox.checked = checkbox.disabled || active.items.some(item => item.number === number);
    }
    slices = active.items.map(sliceColors);
    document.querySelector('#count').textContent = count;
    addNames.disabled = missingNames().length === 0;
    nicknameButton.setAttribute('aria-pressed', active.nicknames);
    bakersButton.setAttribute('aria-pressed', active.items.some(isBakersName));
    shuffle.disabled = count < 2;
    wheelButton.disabled = spinButton.disabled = count === 0;
    spinLabel.textContent = count ? 'spin wheel' : 'add an item to spin';
    if (active.landing) spinLabel.textContent = 'spin again';
    drawWheel(active.landing?.rotation ?? 0);
}

// Draw in a 600-unit square, with the first slice centered under the top pointer.
const turn = Math.PI * 2;
const rimPegs = 40;
ctx.setTransform(2, 0, 0, 2, 600, 600);
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';

function circle(x, y, radius, fill) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, turn);
    ctx.fillStyle = fill;
    ctx.fill();
}

function drawWheel(rotation) {
    const count = active.items.length;
    const step = turn / (count || 1);
    ctx.clearRect(-300, -300, 600, 600);
    circle(0, 0, 299, '#fff');
    circle(0, 0, 295, '#101010');
    for (let i = 0; i < rimPegs; i++) {
        const angle = rotation + i * turn / rimPegs;
        circle(286 * Math.cos(angle), 286 * Math.sin(angle), 3.5, '#fff');
    }
    if (!count) circle(0, 0, 276, '#222');
    ctx.strokeStyle = regulationMode.checked ? '#000' : '#101010';
    ctx.lineWidth = 3;
    active.items.forEach((item, index) => {
        const angle = rotation + index * step - Math.PI / 2;
        const slice = slices[index];
        if (count === 1) {
            circle(0, 0, 276, slice.fill);
        } else {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, 278, angle - step / 2, angle + step / 2);
            ctx.closePath();
            ctx.fillStyle = slice.fill;
            ctx.fill();
            ctx.stroke();
        }

        // Keep short lists upright. Narrow slices have more room along the radius.
        const radial = count > 8;
        const size = radial ? Math.min(26, 540 / count) : 30;
        const width = radial ? 182 : Math.min(176, 1000 / count);
        ctx.save();
        ctx.rotate(angle);
        ctx.translate(174, 0);
        ctx.rotate(radial ? (Math.cos(angle) < 0 ? Math.PI : 0) : -angle);
        ctx.fillStyle = slice.text;
        const name = label(item);
        ctx.font = `bold ${size}px Helvetica, Arial, sans-serif`;
        const shortName = name.length > 16 ? Array.from(name).slice(0, 15).join('') + '…' : name;
        ctx.fillText(shortName, 0, 0, width);
        ctx.restore();
    });
}

function showResult() {
    const index = active.landing.index;
    const item = active.items[index];
    const number = destination(item);
    result.textContent = label(item);
    result.style.color = slices[index].result;
    document.querySelector('#keep-winner').textContent = number ? 'continue' : 'keep';
    selection.returnValue = '';
    selection.showModal();
    sounds.winner();
    if (number) pendingSwitch = setTimeout(() => selection.close(), 1000);
}

function setSpinning(spinning) {
    document.querySelector('.wheel-bar').inert = spinning;
    document.querySelector('.editor').inert = spinning;
    wheelButton.disabled = spinButton.disabled = spinning;
}

function spin() {
    const count = active.items.length;
    // Measure from the first slice's leading edge. The fractional part sets
    // where the pointer stops within the winning slice, whose center is at 0.5.
    const position = Math.random() * count;
    const landing = {
        index: Math.floor(position),
        rotation: (0.5 - position) * turn / count
    };
    const start = active.landing?.rotation ?? 0;
    const end = 8 * turn + landing.rotation;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 5250;
    const turns = (end - start) / turn;
    // The animation and sound share this curve, including the partial last turn.
    const motion = {
        seconds: duration / 1000,
        turns,
        turnsAt: progress => turns * (1 - (1 - progress) ** 3),
        progressAt: distance => 1 - Math.cbrt(1 - distance / turns),
        speedAt: progress => 3 * turns * (1 - progress) ** 2 / (duration / 1000)
    };
    sounds.startSpin(motion, start / turn, rimPegs);
    const started = performance.now();
    setSpinning(true);
    spinLabel.textContent = 'spinning…';

    function frame(now) {
        const progress = Math.max(0, (now - started) / duration);
        if (progress < 1) {
            drawWheel(start + motion.turnsAt(progress) * turn);
            requestAnimationFrame(frame);
            return;
        }
        active.landing = landing;
        setSpinning(false);
        renderItems();
        showResult();
    }
    requestAnimationFrame(frame);
}

spinButton.onclick = wheelButton.onclick = spin;
selectWheel(active);
