// ---------- Time of day ----------
const windowEls = [...document.querySelectorAll('#windows .window')];
const scene = document.getElementById('scene');
let chosenHour = null; // set by clicking the sun or moon

shakeTree($('flameTree'), ['--bloom', '--bloom', '--leaf']);
shakeTree($('mangoTree'), ['--leaf', '--bark']);
scene.querySelector('.gate').addEventListener('click', rattleGate);

// Sky, sun and greeting follow the visitor's own time.
// To preview another time, add ?hour=6, ?hour=17.5 or ?hour=21 to the address.
function updateTimeOfDay() {
    const preview = parseFloat(new URLSearchParams(location.search).get('hour'));
    const now = new Date();
    const realHour = preview >= 0 && preview < 24 ? preview : now.getHours() + now.getMinutes() / 60;
    const hour = chosenHour ?? realHour;

    let sky = 'night';
    if (hour >= 5 && hour < 7) sky = 'dawn';
    else if (hour >= 7 && hour < 16.5) sky = 'day';
    else if (hour >= 16.5 && hour < 18.5) sky = 'dusk';
    scene.dataset.sky = sky;

    // Sun crosses from 5:00 to 18:30, the moon covers the rest of the night
    const isNight = sky === 'night'; // the moon stays high, clear of the roof
    const progress = isNight ? ((hour + 24 - 18.5) % 24) / 10.5 : (hour - 5) / 13.5;
    const sun = $('sun');
    sun.style.left = (isNight ? 27 + progress * 46 : 10 + progress * 80) + '%';
    sun.style.top = (isNight ? 14 : 62 - Math.sin(progress * Math.PI) * 48) + '%';

    let greeting = 'Good evening';
    if (realHour >= 5 && realHour < 12) greeting = 'Good morning';
    else if (realHour >= 12 && realHour < 17) greeting = 'Good afternoon';
    $('greeting').textContent = greeting;
}

// The tower clock always shows the real time and ticks once a second.
// Angles keep growing through the day, so no hand ever spins backwards at 12.
function tick() {
    const now = new Date();
    const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    $('secondHand').style.transform = `rotate(${seconds * 6}deg)`;
    $('minuteHand').style.transform = `rotate(${seconds / 10}deg)`;
    $('hourHand').style.transform = `rotate(${seconds / 120}deg)`;
    setTimeout(tick, 1000 - now.getMilliseconds()); // stay in step with the real second
}
tick();

// Click the sun or moon to move on to the next part of the day
$('sun').addEventListener('click', () => {
    chosenHour = { dawn: 10, day: 17.4, dusk: 20, night: 6 }[scene.dataset.sky];
    if (document.startViewTransition && !calm.matches) document.startViewTransition(updateTimeOfDay);
    else updateTimeOfDay();
});

// Light the campus windows in step with how much of the form is filled in
function updateWindows(form) {
    const inputs = [...form.querySelectorAll('input')];
    const done = inputs.filter(input => {
        const mustMatch = input.dataset.matches && document.getElementById(input.dataset.matches);
        return input.value.trim() !== '' && (!mustMatch || mustMatch.value === input.value);
    }).length;
    const lit = Math.round(done / inputs.length * windowEls.length);
    windowEls.forEach((el, i) => el.classList.toggle('lit', i < lit));
}

function openGate() { scene.classList.add('open'); }
function closeGate() { scene.classList.remove('open'); }

function rattleGate() {
    scene.classList.remove('refused');
    void scene.offsetWidth; // restart the animation on repeated attempts
    scene.classList.add('refused');
}

// ---------- Form helpers ----------
function setNote(input, text, kind = 'bad') {
    const note = document.getElementById(input.id + 'Note');
    note.textContent = text;
    note.className = 'note ' + kind;
}

function setFieldError(input, text) {
    input.classList.toggle('error', Boolean(text));
    input.setAttribute('aria-invalid', String(Boolean(text)));
    setNote(input, text);
}

function showFormError(form, text) {
    form.querySelector('.form-error').textContent = text;
}

// Clear old messages, then check each field. Returns true when it is fine to send.
function validate(form) {
    showFormError(form, '');
    const bad = [...form.querySelectorAll('input')].filter(input => {
        const name = input.labels[0].textContent.toLowerCase();
        let problem = '';
        if (input.value.trim() === '') {
            problem = input.dataset.matches ? 'Enter the password again.' : `Enter your ${name}.`;
        } else if (input.type === 'email' && !input.validity.valid) {
            problem = 'Enter a full email address, like name@example.com.';
        } else if (input.dataset.matches && input.value !== document.getElementById(input.dataset.matches).value) {
            problem = 'The passwords don’t match.';
        }
        setFieldError(input, problem);
        return problem;
    });
    if (bad.length) {
        bad[0].focus();
        rattleGate();
    }
    return bad.length === 0;
}

function setBusy(form, busy, busyText) {
    const button = form.querySelector('.btn-submit');
    button.dataset.label ||= button.textContent;
    button.disabled = busy;
    button.textContent = busy ? busyText : button.dataset.label;
}

function resetForm(form) {
    form.reset();
    form.querySelectorAll('input').forEach(input => setFieldError(input, ''));
    form.querySelectorAll('.reveal').forEach(button => setRevealed(button, false));
    showFormError(form, '');
    updateWindows(form);
}

function showSuccess(form, mainText, subText) {
    form.classList.add('hide');
    document.getElementById('successText').textContent = mainText;
    document.getElementById('successSubText').textContent = subText;
    document.getElementById('successMsg').classList.add('show');
}

function hideSuccess() {
    document.getElementById('successMsg').classList.remove('show');
}

function setRevealed(button, revealed) {
    button.previousElementSibling.type = revealed ? 'text' : 'password';
    button.textContent = revealed ? 'Hide' : 'Show';
    button.setAttribute('aria-label', revealed ? 'Hide password' : 'Show password');
}

document.querySelectorAll('.reveal').forEach(button => {
    button.addEventListener('click', () => {
        setRevealed(button, button.previousElementSibling.type === 'password');
    });
});

document.querySelectorAll('form').forEach(form => {
    form.addEventListener('input', event => {
        setFieldError(event.target, '');
        showFormError(form, '');
        updateWindows(form);

        // Say as soon as the two passwords agree
        const confirm = form.querySelector('[data-matches]');
        if (confirm && confirm.value) {
            const same = confirm.value === document.getElementById(confirm.dataset.matches).value;
            setFieldError(confirm, '');
            if (same) setNote(confirm, 'Passwords match.', 'good');
        }
    });

    // Caps Lock warning on password fields
    form.querySelectorAll('.password-box input').forEach(input => {
        const warning = 'Caps Lock is on.';
        const note = document.getElementById(input.id + 'Note');
        const check = event => {
            if (!event.getModifierState) return; // autofill sends plain events
            if (event.getModifierState('CapsLock')) {
                if (!note.textContent) setNote(input, warning);
            } else if (note.textContent === warning) {
                setNote(input, '');
            }
        };
        input.addEventListener('keydown', check);
        input.addEventListener('keyup', check);
        input.addEventListener('blur', () => {
            if (note.textContent === warning) setNote(input, '');
        });
    });
});

updateTimeOfDay();
setInterval(updateTimeOfDay, 30000);

// ---------- Demo sign in (no server) ----------
function handleLogin() {
    const form = document.getElementById('formContent');
    if (!validate(form)) return;

    // Mock credentials for testing
    const correctUser = "admin";
    const correctPass = "1234";

    const userInp = document.getElementById('username');
    const passInp = document.getElementById('password');

    if (userInp.value === correctUser && passInp.value === correctPass) {
        showSuccess(form, 'Welcome back', 'You’re signed in.');
        openGate();

        // Reset after 4 seconds so it can be tried again
        setTimeout(() => {
            closeGate();
            hideSuccess();
            resetForm(form);
            form.classList.remove('hide');
        }, 4000);
    } else {
        showFormError(form, 'Wrong username or password. Try admin and 1234.');
        rattleGate();
    }
}
