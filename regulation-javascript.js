document.addEventListener('DOMContentLoaded', () => {
    const container = document.querySelector('.regulation-container');
    const toggleButton = document.getElementById('toggleGrid');
    const nameContainer = document.getElementById('nameContainer');
    const randomizeButton = document.querySelector('.regulation-randomize');
    const clickCounter = document.getElementById('clickCounter');
    const addButton = document.getElementById('addButton');
    const subtractButton = document.getElementById('subtractButton');

    let isSixByFour = false;
    let extraItems = [];
    let extraNameBox = null;
    let repeatCount = 0;

/******** nicknames ********/

    const nicknameMap = {
        "andrew": "dilly pop",
        "eric": "lil' sketti",
        "gavin": "triggerman",
        "geoff": "the candy man",
        "nick": "babyface"
    };

    const reverseNicknameMap = Object.fromEntries(
        Object.entries(nicknameMap).map(([k, v]) => [v, k])
    );

/******** nickname hover ********/

    document.addEventListener('mouseover', e => {
        const t = e.target;
        if (!t.matches('.regulation-name-box textarea')) return;

        const value = t.value.trim().toLowerCase();

        if (nicknameMap[value]) {
            t.dataset.originalValue = value;
            t.value = nicknameMap[value];
        }
    });

    document.addEventListener('mouseout', e => {
        const t = e.target;
        if (!t.matches('.regulation-name-box textarea')) return;

        const value = t.value.trim().toLowerCase();

        if (reverseNicknameMap[value]) {
            t.value = reverseNicknameMap[value];
            delete t.dataset.originalValue;
        }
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

        document.querySelectorAll('.regulation-name-box textarea').forEach(t => {
            const val = t.value.trim().toLowerCase();
            if (reverseNicknameMap[val]) {
                t.value = reverseNicknameMap[val];
            }
            delete t.dataset.originalValue;
        });

        const nameBoxes = Array.from(nameContainer.querySelectorAll('.regulation-name-box'));
        const names = nameBoxes.map(box => box.querySelector('textarea').value.trim());

        for (let i = names.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [names[i], names[j]] = [names[j], names[i]];
        }

        nameBoxes.forEach((box, index) => {
            box.querySelector('textarea').value = names[index];
        });

        let currentCount;
        if (clickCounter.textContent === "nice") {
            currentCount = 69;
        } else if (clickCounter.textContent === "summer of 98") {
            currentCount = 98;
        } else if (clickCounter.textContent === "blaze it") {
            currentCount = 420;
        } else if (clickCounter.textContent === "16") {
            currentCount = 16;
        } else if (clickCounter.textContent === "baker's regulation") {
            currentCount = 6;
        } else {
            currentCount = parseInt(clickCounter.textContent);
        }

        if (currentCount === 68) {
            clickCounter.textContent = "nice";
        } else if (currentCount === 97) {
            clickCounter.textContent = "summer of 98";
        } else if (currentCount === 5) {
            clickCounter.textContent = "baker's regulation";
        } else if (currentCount === 419) {
            clickCounter.textContent = "blaze it";
        } else if (currentCount === 16 && repeatCount < 4) {
            repeatCount++;
            clickCounter.innerHTML = `16 <span style="opacity: 0.7;">(${16 + repeatCount})</span>`;
        } else {
            if (currentCount === 16) {
                repeatCount = 0;
                clickCounter.textContent = "21";
            } else {
                clickCounter.textContent = currentCount + 1;
            }
        }
        updateBoxImages();
    }
    


/******** bakers regulation toggle ********/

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
                extraNameBox.innerHTML = '<textarea placeholder="">johnny caviar</textarea>';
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

/******** name box images ********/

const toggleBoxImages = document.getElementById('toggleBoxImages');

const nameImages = {
    "andrew": "https://github.com/regulationdrafts/regulationdrafts.github.io/blob/main/andrew.png?raw=true",
    "nick": "https://github.com/regulationdrafts/regulationdrafts.github.io/blob/main/nick.png?raw=true",
    "eric": "https://github.com/regulationdrafts/regulationdrafts.github.io/blob/main/eric.png?raw=true",
    "geoff": "https://github.com/regulationdrafts/regulationdrafts.github.io/blob/main/geoff.png?raw=true",
    "gavin": "https://github.com/regulationdrafts/regulationdrafts.github.io/blob/main/gavin.png?raw=true"
};

let boxImagesEnabled = false;

function updateBoxImages() {
    document.querySelectorAll('.regulation-name-box textarea').forEach(textarea => {
        const name = textarea.value.trim().toLowerCase();

        if (boxImagesEnabled && nameImages[name]) {
            textarea.style.backgroundImage = `url("${nameImages[name]}")`;
        } else {
            textarea.style.backgroundImage = '';
        }
    });
}

toggleBoxImages.addEventListener('click', () => {
    boxImagesEnabled = !boxImagesEnabled;
    updateBoxImages();
});