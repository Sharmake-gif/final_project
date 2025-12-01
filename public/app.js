let currentEdit = null;

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const usernameInput = document.getElementById('username');
      const passwordInput = document.getElementById('password');

      const username = usernameInput ? usernameInput.value.trim() : '';
      const password = passwordInput ? passwordInput.value.trim() : '';

      if (!username || !password) {
        if (loginError) loginError.textContent = 'Please enter username and password.';
        return;
      }

      if (username.length < 3) {
        if (loginError) loginError.textContent = 'Username must be at least 3 characters.';
        return;
      }

      if (password.length < 3) {
        if (loginError) loginError.textContent = 'Password must be at least 3 characters.';
        return;
      }

      try {
        const res = await fetch('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (!data.success) {
          if (loginError) loginError.textContent = data.message || 'Login failed.';
          return;
        }

        window.location.href = '/choose-sport';
      } catch (err) {
        console.error('Login error:', err);
        if (loginError) loginError.textContent = 'Server error. Try again.';
      }
    });
  }

  const sportButtons = document.querySelectorAll('.sport-btn[data-sport]');
  if (sportButtons.length > 0) {
    sportButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sport = btn.dataset.sport;
        if (!sport) return;
        window.location.href = `/dashboard?sport=${encodeURIComponent(sport)}`;
      });
    });
  }

  const dashboardRoot = document.getElementById('dashboard-root');

  if (dashboardRoot) {
    const urlParams = new URLSearchParams(window.location.search);
    const sport = (urlParams.get('sport') || '').toUpperCase();

    const sportLabel = document.getElementById('selected-sport-label');
    const tableBody = document.getElementById('players-table-body');
    const summaryBox = document.getElementById('dashboard-summary');

    if (!sport) {
      window.location.href = '/choose-sport';
      return;
    }

    if (sportLabel) {
      sportLabel.textContent = sport;
    }

    setupAddPlayerForm(sport, { tableBody, summaryBox });
    loadDashboardData(sport, { tableBody, summaryBox });
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        const res = await fetch('/logout', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          window.location.href = '/login.html';
        }
      } catch (err) {
        console.error('Logout error:', err);
      }
    });
  }

  const homeBtn = document.getElementById('home-btn');
  if (homeBtn) {
    homeBtn.addEventListener('click', () => {
      window.location.href = '/choose-sport';
    });
  }

  const userDisplay = document.getElementById('user-display');
  if (userDisplay) {
    fetch('/api/user')
      .then(res => res.json())
      .then(data => {
        if (data.username) {
          userDisplay.textContent = `Welcome, ${data.username}`;
        }
      })
      .catch(err => console.error('User fetch error:', err));
  }
});

function resetFormMode() {
  currentEdit = null;

  const formTitle = document.getElementById('form-title');
  const submitBtn = document.getElementById('submit-player-btn');
  const idInput = document.getElementById('player-id');

  if (formTitle) formTitle.textContent = 'Add Player';
  if (submitBtn) submitBtn.textContent = 'Save Player';
  if (idInput) idInput.value = '';
}

function startEditPlayer(sport, player) {
  currentEdit = { sport, id: player.id };

  const formTitle = document.getElementById('form-title');
  const submitBtn = document.getElementById('submit-player-btn');
  const idInput = document.getElementById('player-id');

  const nameInput = document.getElementById('player-name');
  const teamInput = document.getElementById('player-team');
  const stat1Input = document.getElementById('stat1-input');
  const stat2Input = document.getElementById('stat2-input');
  const stat3Input = document.getElementById('stat3-input');

  if (formTitle) formTitle.textContent = 'Edit Player';
  if (submitBtn) submitBtn.textContent = 'Update Player';
  if (idInput) idInput.value = player.id;

  if (nameInput) nameInput.value = player.name ?? '';
  if (teamInput) teamInput.value = player.team ?? '';

  if (sport === 'NBA') {
    if (stat1Input) stat1Input.value = player.points ?? '';
    if (stat2Input) stat2Input.value = player.rebounds ?? '';
    if (stat3Input) stat3Input.value = player.assists ?? '';
  } else if (sport === 'NFL') {
    if (stat1Input) stat1Input.value = player.yards ?? '';
    if (stat2Input) stat2Input.value = player.touchdowns ?? '';
    if (stat3Input) stat3Input.value = player.receptions ?? '';
  } else if (sport === 'SOCCER') {
    if (stat1Input) stat1Input.value = player.goals ?? '';
    if (stat2Input) stat2Input.value = player.assists ?? '';
    if (stat3Input) stat3Input.value = player.matches ?? '';
  } else {
    if (stat1Input) stat1Input.value = '';
    if (stat2Input) stat2Input.value = '';
    if (stat3Input) stat3Input.value = '';
  }
}

async function deletePlayer(sport, id, refs) {
  const { tableBody, summaryBox } = refs;

  const confirmed = window.confirm('Are you sure you want to delete this player?');
  if (!confirmed) return;

  let url = '';

  if (sport === 'NBA') {
    url = `/api/nba/${id}`;
  } else if (sport === 'NFL') {
    url = `/api/nfl/${id}`;
  } else if (sport === 'SOCCER') {
    url = `/api/soccer/${id}`;
  } else {
    console.error('Invalid sport for delete:', sport);
    return;
  }

  try {
    const res = await fetch(url, { method: 'DELETE' });
    const data = await res.json();

    if (!data.success) {
      console.error('Delete failed:', data.error);
      return;
    }

    if (currentEdit && currentEdit.id === id && currentEdit.sport === sport) {
      resetFormMode();
      const form = document.getElementById('add-player-form');
      if (form) form.reset();
    }

    loadDashboardData(sport, { tableBody, summaryBox });
  } catch (err) {
    console.error('Error deleting player:', err);
  }
}

function setupAddPlayerForm(sport, refs) {
  resetFormMode();

  const addForm = document.getElementById('add-player-form');
  const msgEl = document.getElementById('add-player-message');

  const stat1Label = document.getElementById('stat1-label');
  const stat2Label = document.getElementById('stat2-label');
  const stat3Label = document.getElementById('stat3-label');

  const stat1Input = document.getElementById('stat1-input');
  const stat2Input = document.getElementById('stat2-input');
  const stat3Input = document.getElementById('stat3-input');

  const nameInput = document.getElementById('player-name');
  const teamInput = document.getElementById('player-team');
  const idInput = document.getElementById('player-id');

  if (sport === 'NBA') {
    if (stat1Label) stat1Label.textContent = 'Points';
    if (stat2Label) stat2Label.textContent = 'Rebounds';
    if (stat3Label) stat3Label.textContent = 'Assists';
  } else if (sport === 'NFL') {
    if (stat1Label) stat1Label.textContent = 'Yards';
    if (stat2Label) stat2Label.textContent = 'Touchdowns';
    if (stat3Label) stat3Label.textContent = 'Receptions';
  } else if (sport === 'SOCCER') {
    if (stat1Label) stat1Label.textContent = 'Goals';
    if (stat2Label) stat2Label.textContent = 'Assists';
    if (stat3Label) stat3Label.textContent = 'Matches';
  } else {
    if (stat1Label) stat1Label.textContent = 'Stat 1';
    if (stat2Label) stat2Label.textContent = 'Stat 2';
    if (stat3Label) stat3Label.textContent = 'Stat 3';
  }

  if (!addForm) return;

  addForm.onsubmit = async (e) => {
    e.preventDefault();
    if (msgEl) msgEl.textContent = '';

    const name = nameInput ? nameInput.value.trim() : '';
    const team = teamInput ? teamInput.value.trim() : '';

    const s1 = stat1Input ? stat1Input.value.trim() : '';
    const s2 = stat2Input ? stat2Input.value.trim() : '';
    const s3 = stat3Input ? stat3Input.value.trim() : '';

    if (!name || !team) {
      if (msgEl) msgEl.textContent = 'Name and Team are required.';
      return;
    }

    const statValues = [s1, s2, s3];
    for (let i = 0; i < statValues.length; i++) {
      const v = statValues[i];
      if (v !== '') {
        const num = Number(v);
        if (Number.isNaN(num) || num < 0) {
          if (msgEl) msgEl.textContent = 'Stats must be positive numbers.';
          return;
        }
      }
    }

    let url = '';
    let method = 'POST';
    let payload = { name, team };

    if (currentEdit && currentEdit.sport === sport && idInput && idInput.value) {
      method = 'PUT';
    }

    if (sport === 'NBA') {
      payload.points = Number(s1 || 0);
      payload.rebounds = Number(s2 || 0);
      payload.assists = Number(s3 || 0);
      url = method === 'POST' ? '/api/nba' : `/api/nba/${idInput.value}`;
    } else if (sport === 'NFL') {
      payload.yards = Number(s1 || 0);
      payload.touchdowns = Number(s2 || 0);
      payload.receptions = Number(s3 || 0);
      url = method === 'POST' ? '/api/nfl' : `/api/nfl/${idInput.value}`;
    } else if (sport === 'SOCCER') {
      payload.goals = Number(s1 || 0);
      payload.assists = Number(s2 || 0);
      payload.matches = Number(s3 || 0);
      url = method === 'POST' ? '/api/soccer' : `/api/soccer/${idInput.value}`;
    } else {
      if (msgEl) msgEl.textContent = 'Invalid sport for add/edit form.';
      return;
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success === false) {
        if (msgEl) msgEl.textContent = data.error || 'Failed to save player.';
        return;
      }

      if (addForm) addForm.reset();
      if (idInput) idInput.value = '';

      if (msgEl) msgEl.textContent =
        method === 'POST' ? 'Player added!' : 'Player updated!';

      resetFormMode();
      loadDashboardData(sport, refs);
    } catch (err) {
      console.error('Error saving player:', err);
      if (msgEl) msgEl.textContent = 'Server error. Try again.';
    }
  };
}

async function loadDashboardData(sport, refs) {
  const { tableBody, summaryBox } = refs;

  try {
    const res = await fetch(`/api/dashboard-data?sport=${encodeURIComponent(sport)}`);
    const payload = await res.json();

    if (!payload.success) {
      console.error('Dashboard error:', payload.error);
      if (summaryBox) {
        summaryBox.innerHTML = `
          <div class="card">
            <h3>${sport} Dashboard</h3>
            <p>Could not load data for this sport.</p>
          </div>
        `;
      }
      return;
    }

    const players = payload.players || [];

    if (summaryBox) {
      if (players.length === 0) {
        summaryBox.innerHTML = `
          <div class="card">
            <h3>${sport} Dashboard</h3>
            <p>No players found for this sport yet.</p>
          </div>
        `;
      } else {
        const top = players[0];

        summaryBox.innerHTML = `
          <div class="card">
            <h3>${sport} Spotlight Player</h3>
            <p><strong>Name:</strong> ${top.name}</p>
            <p><strong>Team:</strong> ${top.team || 'N/A'}</p>
            <p><strong>Main Stat:</strong>
              ${
                sport === 'NBA'
                  ? `${top.points ?? 0} PTS`
                  : sport === 'NFL'
                  ? `${top.yards ?? 0} YDS`
                  : sport === 'SOCCER'
                  ? `${top.goals ?? 0} GOALS`
                  : ''
              }
            </p>
          </div>
        `;
      }
    }

    if (tableBody) {
      tableBody.innerHTML = '';

      players.forEach((player) => {
        const tr = document.createElement('tr');

        let stat1 = '';
        let stat2 = '';
        let stat3 = '';

        if (sport === 'NBA') {
          stat1 = `${player.points ?? 0} PTS`;
          stat2 = `${player.rebounds ?? 0} REB`;
          stat3 = `${player.assists ?? 0} AST`;
        } else if (sport === 'NFL') {
          stat1 = `${player.yards ?? 0} YDS`;
          stat2 = `${player.touchdowns ?? 0} TD`;
          stat3 = `${player.receptions ?? 0} REC`;
        } else if (sport === 'SOCCER') {
          stat1 = `${player.goals ?? 0} G`;
          stat2 = `${player.assists ?? 0} A`;
          stat3 = `${player.matches ?? 0} M`;
        }

        tr.innerHTML = `
          <td>${player.name}</td>
          <td>${player.team || ''}</td>
          <td>${stat1}</td>
          <td>${stat2}</td>
          <td>${stat3}</td>
        `;

        const actionsTd = document.createElement('td');

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'table-btn edit-btn';
        editBtn.addEventListener('click', () => {
          startEditPlayer(sport, player);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'table-btn delete-btn';
        deleteBtn.addEventListener('click', () => {
          deletePlayer(sport, player.id, refs);
        });

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(deleteBtn);
        tr.appendChild(actionsTd);

        tableBody.appendChild(tr);
      });
    }
  } catch (err) {
    console.error('Error loading dashboard data:', err);
    if (summaryBox) {
      summaryBox.innerHTML = `
        <div class="card">
          <h3>${sport} Dashboard</h3>
          <p>There was a problem loading data. Try again later.</p>
        </div>
      `;
    }
  }
}
