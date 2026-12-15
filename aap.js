require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const YandexStrategy = require('passport-yandex').Strategy;

const app = express();
const PORT = process.env.PORT || 3000;

const YANDEX_CLIENT_ID = process.env.YANDEX_CLIENT_ID;
const YANDEX_CLIENT_SECRET = process.env.YANDEX_CLIENT_SECRET;

// 1. Настройка сессий
app.use(session({
  secret: 'secret_key_for_session',
  resave: false,
  saveUninitialized: false
}));

// 2. Инициализация Passport
app.use(passport.initialize());
app.use(passport.session());

// Сериализация и десериализация пользователя в сессии
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((obj, done) => {
  done(null, obj);
});

// 3. Настройка стратегии Passport-Yandex
passport.use(new YandexStrategy({
    clientID: YANDEX_CLIENT_ID,
    clientSecret: YANDEX_CLIENT_SECRET,
    callbackURL: `http://localhost:${PORT}/auth/yandex/callback`
  },
  (accessToken, refreshToken, profile, done) => {
    // Здесь возвращаем профиль пользователя из Яндекса
    return done(null, profile);
  }
));

// Middleware для проверки, авторизован ли пользователь
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/login');
}

// Главная страница для удобства навигации
app.get('/', (req, res) => {
  res.send('<h1>Главная</h1><a href="/login">Войти через Яндекс</a> | <a href="/profile">Профиль</a>');
});

// РОУТ 1: GET /login — Авторизация пользователя
app.get('/login', passport.authenticate('yandex'));

// Callback-роут, на который Яндекс возвращает пользователя после входа
app.get('/auth/yandex/callback',
  passport.authenticate('yandex', { failureRedirect: '/' }),
  (req, res) => {
    res.redirect('/profile');
  }
);

// РОУТ 2: GET /profile — Страница профиля (доступна только авторизованным)
app.get('/profile', ensureAuthenticated, (req, res) => {
  res.send(`
    <h1>Профиль пользователя</h1>
    <p><strong>Имя:</strong> ${req.user.displayName}</p>
    <p><strong>ID:</strong> ${req.user.id}</p>
    <pre>${JSON.stringify(req.user, null, 2)}</pre>
    <a href="/logout">Выйти</a>
  `);
});

// РОУТ 3: GET /logout — Выход из системы
app.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) { return next(err); }
    res.redirect('/');
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});