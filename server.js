require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const mysql = require('mysql2/promise');

const app = express();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: 'supersecretkey',
    resave: false,
    saveUninitialized: false,
  })
);

app.use(express.static(path.join(__dirname, 'public')));

function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login.html');
  }
  next();
}

app.get('/', (req, res) => {
  res.redirect('/login.html');
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ success: false, message: 'Username and password required' });
  }

  req.session.user = { username };
  return res.json({ success: true });
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

app.get('/api/user', requireLogin, (req, res) => {
  res.json({ username: req.session.user.username });
});

app.get('/choose-sport', requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'protected', 'choose-sport.html'));
});

app.get('/dashboard', requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'protected', 'dashboard.html'));
});

app.get('/api/dashboard-data', requireLogin, async (req, res) => {
  const sport = (req.query.sport || '').toUpperCase();

  try {
    let rows;

    if (sport === 'NBA') {
      [rows] = await pool.query(
        'SELECT * FROM nba_players ORDER BY points DESC LIMIT 20'
      );
    } else if (sport === 'NFL') {
      [rows] = await pool.query(
        'SELECT * FROM nfl_players ORDER BY yards DESC LIMIT 20'
      );
    } else if (sport === 'SOCCER') {
      [rows] = await pool.query(
        'SELECT * FROM soccer_players ORDER BY goals DESC LIMIT 20'
      );
    } else {
      return res.status(400).json({ success: false, error: 'Invalid sport' });
    }

    res.json({ success: true, sport, players: rows });
  } catch (err) {
    console.error('ERROR /api/dashboard-data:', err);
    res.status(500).json({ success: false, error: 'DB error' });
  }
});

app.get('/api/players', requireLogin, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM players ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/players', requireLogin, async (req, res) => {
  try {
    const { name, team, position, points, rebounds, assists, goals } = req.body;

    const [result] = await pool.query(
      `INSERT INTO players (name, team, position, points, rebounds, assists, goals)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        team,
        position || '',
        parseInt(points || 0),
        parseInt(rebounds || 0),
        parseInt(assists || 0),
        parseInt(goals || 0),
      ]
    );

    const [newPlayer] = await pool.query(
      'SELECT * FROM players WHERE id = ?',
      [result.insertId]
    );

    res.json(newPlayer[0]);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/players/:id', requireLogin, async (req, res) => {
  try {
    const id = req.params.id;
    const { name, team, position, points, rebounds, assists, goals } = req.body;

    await pool.query(
      `UPDATE players SET name=?, team=?, position=?, points=?, rebounds=?, assists=?, goals=?
       WHERE id=?`,
      [
        name,
        team,
        position || '',
        parseInt(points || 0),
        parseInt(rebounds || 0),
        parseInt(assists || 0),
        parseInt(goals || 0),
        id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM players WHERE id=?', [id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/players/:id', requireLogin, async (req, res) => {
  try {
    await pool.query('DELETE FROM players WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.get('/api/soccer', requireLogin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM soccer_players ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/soccer', requireLogin, async (req, res) => {
  try {
    const { name, team, goals, assists, matches } = req.body;

    await pool.query(
      `INSERT INTO soccer_players (name, team, goals, assists, matches)
       VALUES (?, ?, ?, ?, ?)`,
      [name, team, goals || 0, assists || 0, matches || 0]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/soccer/:id', requireLogin, async (req, res) => {
  try {
    const { name, team, goals, assists, matches } = req.body;

    await pool.query(
      `UPDATE soccer_players
       SET name=?, team=?, goals=?, assists=?, matches=?
       WHERE id=?`,
      [name, team, goals || 0, assists || 0, matches || 0, req.params.id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/soccer/:id', requireLogin, async (req, res) => {
  try {
    await pool.query('DELETE FROM soccer_players WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.get('/api/nfl', requireLogin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM nfl_players ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/nfl', requireLogin, async (req, res) => {
  try {
    const { name, team, touchdowns, yards, receptions } = req.body;

    await pool.query(
      `INSERT INTO nfl_players (name, team, touchdowns, yards, receptions)
       VALUES (?, ?, ?, ?, ?)`,
      [name, team, touchdowns || 0, yards || 0, receptions || 0]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/nfl/:id', requireLogin, async (req, res) => {
  try {
    const { name, team, touchdowns, yards, receptions } = req.body;

    await pool.query(
      `UPDATE nfl_players
       SET name=?, team=?, touchdowns=?, yards=?, receptions=?
       WHERE id=?`,
      [name, team, touchdowns || 0, yards || 0, receptions || 0, req.params.id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/nfl/:id', requireLogin, async (req, res) => {
  try {
    await pool.query('DELETE FROM nfl_players WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.get('/api/nba', requireLogin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM nba_players ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.post('/api/nba', requireLogin, async (req, res) => {
  try {
    const { name, team, points, rebounds, assists } = req.body;

    await pool.query(
      `INSERT INTO nba_players (name, team, points, rebounds, assists)
       VALUES (?, ?, ?, ?, ?)`,
      [name, team, points || 0, rebounds || 0, assists || 0]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.put('/api/nba/:id', requireLogin, async (req, res) => {
  try {
    const { name, team, points, rebounds, assists } = req.body;

    await pool.query(
      `UPDATE nba_players
       SET name=?, team=?, points=?, rebounds=?, assists=?
       WHERE id=?`,
      [name, team, points || 0, rebounds || 0, assists || 0, req.params.id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

app.delete('/api/nba/:id', requireLogin, async (req, res) => {
  try {
    await pool.query('DELETE FROM nba_players WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'DB error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
});
