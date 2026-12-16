document.addEventListener('DOMContentLoaded', () => {
    const container = document.querySelector('.regulation-container');
    const toggleButton = document.getElementById('toggleGrid');
    const nameContainer = document.getElementById('nameContainer');
    const randomizeButton = document.querySelector('.regulation-randomize');
    const counter = new RandomisationCounter(document.getElementById('clickCounter'));
    counter.render();
    const addButton = document.getElementById('addButton');
    const subtractButton = document.getElementById('subtractButton');

    let isSixByFour = false;
    let extraItems = [];
    let extraNameBox = null;

/******** nicknames ********/

    const nicknameButton = document.getElementById('use-nicknames');
    let useNicknames = false;
    const originalName = field => field.dataset.originalValue ?? field.value;

    function displayName(field, name, preview = false) {
        const member = regulationMember(name);
        if (member && (useNicknames || preview)) {
            field.dataset.originalValue = name;
            field.value = member.nickname.toLowerCase();
        } else {
            delete field.dataset.originalValue;
            field.value = name;
        }
    }

    nicknameButton.onclick = () => {
        useNicknames = !useNicknames;
        nicknameButton.setAttribute('aria-pressed', useNicknames);
        nameContainer.querySelectorAll('textarea').forEach(field => displayName(field, originalName(field)));
    };

    // Keep the original hover preview when persistent nicknames are off.
    nameContainer.addEventListener('mouseover', ({ target }) => {
        if (!useNicknames && target.matches('textarea:not(:focus)')) {
            displayName(target, originalName(target), true);
        }
    });
    nameContainer.addEventListener('mouseout', ({ target }) => {
        if (!useNicknames && target.dataset.originalValue) displayName(target, originalName(target));
    });
    nameContainer.addEventListener('input', ({ target }) => delete target.dataset.originalValue);
    nameContainer.addEventListener('focusout', ({ target }) => {
        if (target.matches('textarea')) displayName(target, originalName(target));
    });

/******** box images ********/

    function handlePaste(event) {
        event.preventDefault();
        const pastedData = (event.clipboardData || window.clipboardData).getData('text');
        if (pastedData.startsWith('http://') || pastedData.startsWith('https://')) {
            this.style.backgroundImage = `url(${pastedData})`;
            this.style.backgroundSize = 'cover';
            this.style.backgroundPosition = 'center';
            this.style.backgroundRepeat = 'no-repeat';
            this.textContent = '';
        } else {
            document.execCommand('insertText', false, pastedData);
        }
    }

    function applyPasteListener() {
        document.querySelectorAll('.regulation-item').forEach(item => {
            item.removeEventListener('paste', handlePaste);
            item.addEventListener('paste', handlePaste);
        });
    }

    applyPasteListener();

/******** randomiser ********/

    function randomizeNames() {

        const fields = Array.from(nameContainer.querySelectorAll('textarea'));
        const names = fields.map(originalName);

        for (let i = names.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [names[i], names[j]] = [names[j], names[i]];
        }

        fields.forEach((field, index) => displayName(field, names[index]));

        counter.increment();
    }

/******** graysie toggle ********/

    function toggleGrid() {
        if (isSixByFour) {
            container.classList.remove('grid-6x4');
            nameContainer.classList.remove('grid-6x1');

            if (extraItems.length > 0) {
                extraItems.forEach(item => item.remove());
                extraItems = [];
            }
            if (extraNameBox) {
                extraNameBox.remove();
                extraNameBox = null;
            }
        } else {
            container.classList.add('grid-6x4');
            nameContainer.classList.add('grid-6x1');

            if (container.children.length < 24) {
                for (let i = 0; i < 4; i++) {
                    const newItem = document.createElement('div');
                    newItem.className = 'regulation-item';
                    newItem.contentEditable = 'true';
                    container.appendChild(newItem);
                    extraItems.push(newItem);
                }
                applyPasteListener();
            }

            if (!extraNameBox) {
                extraNameBox = document.createElement('div');
                extraNameBox.className = 'regulation-name-box';
                const field = document.createElement('textarea');
                field.value = bakersName.toLowerCase();
                extraNameBox.append(field);
                nameContainer.appendChild(extraNameBox);
            }
        }

        isSixByFour = !isSixByFour;

        const maxWidth = isSixByFour ? '125px' : '150px';
        document.querySelectorAll('.regulation-item').forEach(item => {
            item.style.maxWidth = maxWidth;
        });
    }

/******** add subtract rows ********/

    function addRow() {
        const itemsToAdd = isSixByFour ? 6 : 5;
        for (let i = 0; i < itemsToAdd; i++) {
            const newItem = document.createElement('div');
            newItem.className = 'regulation-item';
            newItem.contentEditable = 'true';
            container.appendChild(newItem);
        }
        applyPasteListener();
    }

    function subtractRow() {
        const itemsToRemove = isSixByFour ? 6 : 5;
        const currentItems = container.querySelectorAll('.regulation-item');

        if (currentItems.length >= itemsToRemove) {
            for (let i = 0; i < itemsToRemove; i++) {
                currentItems[currentItems.length - 1 - i].remove();
            }
        }
    }

    toggleButton.addEventListener('click', toggleGrid);
    randomizeButton.addEventListener('click', randomizeNames);
    addButton.addEventListener('click', addRow);
    subtractButton.addEventListener('click', subtractRow);
});

function myFunction() {
  var x = document.getElementById("regulation-waiting");
  if (x.style.display === "block") {
    x.style.display = "none";
  } else {
    x.style.display = "block";
  }
}