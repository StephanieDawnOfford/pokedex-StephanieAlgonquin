const $properties = document.getElementById('properties');
const $more = document.getElementById('more');
const $dialog = document.getElementById('dialog');
const $caughtList = document.getElementById('caught-list');
const $viewCaught = document.getElementById('view-caught');

let offset = 0; 
const limit = 20; 
let caughtPokemon = JSON.parse(localStorage.getItem('caughtPokemon')) || [];

// Function to display pokemon properties on the page
function displayProperties(properties) {
  $properties.innerHTML += properties.reduce((html, pokemon) => {
    const isCaught = caughtPokemon.some(p => p.id === pokemon.id);
    return html + `
      <div class="property ${isCaught ? 'caught' : ''}" data-id="${pokemon.id}">
        <div class="property-image">
          <img src="${pokemon.sprite}" alt="${pokemon.name}">
          ${isCaught ? '<div class="caught-overlay">Caught</div>' : ''}
        </div>
        <h2 class="property-title">${pokemon.name}</h2>
        <p class="property-type">Type: ${pokemon.type.join(', ')}</p>
      </div>
    `;
  }, '');
}

// Function to display the detailed view of a pokemon
function displayDeed(pokemon) {
  const isCaught = caughtPokemon.some(p => p.id === pokemon.id);

  $dialog.innerHTML = `
    <div class="deed">
      <div class="deed-image">
        <img src="${pokemon.sprite}" alt="${pokemon.name}">
      </div>
      <h2 class="deed-title">${pokemon.name}</h2>
      <p><strong>Type:</strong> ${pokemon.type.join(', ')}</p>
      <p><strong>Height:</strong> ${pokemon.height / 10} m</p>
      <p><strong>Weight:</strong> ${pokemon.weight / 10} kg</p>
      <p><strong>Base Stats:</strong></p>
      <ul>
        ${pokemon.stats.map(stat => `<li>${stat.name}: ${stat.value}</li>`).join('')}
      </ul>
      <button id="catch-button">${isCaught ? 'Release' : 'Catch'}</button>
    </div>
  `;
  $dialog.showModal();

  document.getElementById('catch-button').addEventListener('click', () => {
    toggleCatch(pokemon);
  });
}

// Function to fetch details of a pokemon by its URL
async function fetchPokemonDetails(url) {
  const response = await fetch(url);
  const data = await response.json();
  return {
    id: data.id,
    name: data.name,
    sprite: data.sprites.other['official-artwork'].front_default,
    type: data.types.map(type => type.type.name),
    height: data.height,
    weight: data.weight,
    stats: data.stats.map(stat => ({
    name: stat.stat.name,
    value: stat.base_stat
    }))
  };
}

// Function to load a batch of pokemon starting from the given offset
async function loadPokemonBatch(offset, limit) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon?offset=${offset}&limit=${limit}`);
  const data = await response.json();

  const pokemonDetails = await Promise.all(
    data.results.map(pokemon => fetchPokemonDetails(pokemon.url))
  );

  displayProperties(pokemonDetails);
}

// Function to handle toggling a pokemon's caught status
function toggleCatch(pokemon) {
  const index = caughtPokemon.findIndex(p => p.id === pokemon.id);

  if (index === -1) {
    caughtPokemon.push(pokemon);
  } else {
    caughtPokemon.splice(index, 1);
  }

  localStorage.setItem('caughtPokemon', JSON.stringify(caughtPokemon));
  $dialog.close();
  $properties.innerHTML = ''; 
  offset = 0; 
  loadPokemonBatch(offset, limit); 
}

// display the list of caught pokemon
function displayCaughtPokemon() {
  $caughtList.innerHTML = caughtPokemon.reduce((html, pokemon) => html + `
    <div class="caught-property" data-id="${pokemon.id}">
      <div class="property-image">
        <img src="${pokemon.sprite}" alt="${pokemon.name}">
      </div>
      <h2 class="property-title">${pokemon.name}</h2>
      <button class="release-button">Release</button>
    </div>
  `, '');

  document.querySelectorAll('.release-button').forEach(button => {
    button.addEventListener('click', (e) => {
      const $property = e.target.closest('.caught-property');
      const pokemonId = parseInt($property.dataset.id, 10);
      caughtPokemon = caughtPokemon.filter(p => p.id !== pokemonId);
      localStorage.setItem('caughtPokemon', JSON.stringify(caughtPokemon));
      displayCaughtPokemon();
    });
  });
}

// Load more pokemon when the button is clicked
$more.addEventListener('click', async function () {
  offset += limit; 
  await loadPokemonBatch(offset, limit);  
});

// Event listener to handle click on pokemon properties to show details
$properties.addEventListener('click', async function (e) {
  const $property = e.target.closest('.property');
  if ($property) {
    const pokemonId = parseInt($property.dataset.id, 10);
    const pokemon = await fetchPokemonDetails(`https://pokeapi.co/api/v2/pokemon/${pokemonId}/`);
    displayDeed(pokemon);
  }
});

$dialog.addEventListener('click', function (e) {
  if (e.target === $dialog) {
    $dialog.close();
  }
});

$viewCaught.addEventListener('click', function () {
  displayCaughtPokemon();
  $caughtList.parentElement.style.display = 'block';
});

(async function () {
  await loadPokemonBatch(offset, limit); 
  offset += limit;  
})();
