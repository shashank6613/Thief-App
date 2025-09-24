const form = document.getElementById('userForm');
const nameInput = document.getElementById('name');
const countryInput = document.getElementById('country');
const datalist = document.getElementById('country-list');
const msg = document.getElementById('msg');

// helper to toggle mood classes
const root = document.body;

function setMood(state) {
  root.classList.remove('happy','angry');
  if (state) root.classList.add(state);
}

// load countries for datalist
fetch('/api/countries').then(r => r.json()).then(list => {
  list.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    datalist.appendChild(opt);
  });
}).catch(() => {});

function validName(str) {
  return /^[A-Za-z][A-Za-z\s'\-]{1,49}$/.test(String(str).trim());
}

let countryCache = new Set();
fetch('/api/countries').then(r => r.json()).then(list => {
  countryCache = new Set(list.map(c => c.toLowerCase()));
});

function isValidCountry(value) {
  return countryCache.has(String(value).trim().toLowerCase());
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  setMood(null);
  msg.textContent = '';

  const name = nameInput.value;
  const country = countryInput.value;

  if (!validName(name) || !isValidCountry(country)) {
    setMood('angry');
    msg.textContent = !validName(name)
      ? "Invalid name: letters, spaces, apostrophes and hyphens only."
      : "Please choose an existing country from the list.";
    return;
  }

  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, country })
    });
    const data = await res.json();
    if (data.ok) {
      setMood('happy');
      msg.textContent = "Got this!, I'm pleased Homie. 😅";
      form.reset();
    } else {
      setMood('angry');
      msg.textContent = data.error || "Something went wrong.";
    }
  } catch (err) {
    setMood('angry');
    msg.textContent = "Network error.";
  }
});
