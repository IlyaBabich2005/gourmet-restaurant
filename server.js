import express from 'express';
import sqlite3 from 'sqlite3';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Создаем папку для изображений, если её нет
const imagesDir = join(__dirname, 'frontend', 'images');
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

// Настройка multer для загрузки файлов
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, imagesDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'frontend')));

// Инициализация базы данных
const db = new sqlite3.Database(':memory:');

// Создание таблиц
db.serialize(() => {
  // Пользователи
  db.run(`CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password TEXT,
    name TEXT,
    phone TEXT,
    role TEXT DEFAULT 'customer',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Настройки ресторана
  db.run(`CREATE TABLE restaurant_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    opening_time TEXT DEFAULT '10:00',
    closing_time TEXT DEFAULT '22:00',
    max_tables INTEGER DEFAULT 10,
    max_guests_per_table INTEGER DEFAULT 6
  )`);

  // Меню
  db.run(`CREATE TABLE menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    category TEXT NOT NULL,
    image_url TEXT,
    available BOOLEAN DEFAULT true,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Заказы
  db.run(`CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    customer_name TEXT,
    customer_email TEXT,
    customer_phone TEXT,
    total_amount REAL,
    status TEXT DEFAULT 'pending',
    delivery_address TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Элементы заказа
  db.run(`CREATE TABLE order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    menu_item_id TEXT,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY (order_id) REFERENCES orders (id),
    FOREIGN KEY (menu_item_id) REFERENCES menu_items (id)
  )`);

  // Бронирования
  db.run(`CREATE TABLE reservations (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT,
    customer_phone TEXT,
    reservation_date TEXT NOT NULL,
    reservation_time TEXT NOT NULL,
    guests INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Отзывы
  db.run(`CREATE TABLE feedback (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    customer_name TEXT,
    customer_email TEXT,
    message TEXT NOT NULL,
    rating INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    replied BOOLEAN DEFAULT false,
    reply_text TEXT,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Новости и акции
  db.run(`CREATE TABLE news (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Создание администратора по умолчанию
  const adminId = uuidv4();
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.run(
    `INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)`,
    [adminId, 'admin@restaurant.com', hashedPassword, 'Administrator', 'admin']
  );

  // Настройки ресторана по умолчанию
  db.run(`INSERT INTO restaurant_settings (opening_time, closing_time, max_tables, max_guests_per_table) 
          VALUES ('10:00', '22:00', 10, 6)`);

  // Добавление тестовых данных в меню
  const menuItems = [
    {
      id: uuidv4(), name: 'Стейк Рибай', 
      description: 'Премиальный стейк с овощами на гриле', 
      price: 45.90, category: 'main', 
      image_url: '/images/steak.jpg'
    },
    {
      id: uuidv4(), name: 'Цезарь с креветками', 
      description: 'Свежий салат с тигровыми креветками', 
      price: 22.50, category: 'salads', 
      image_url: '/images/caesar.jpg'
    },
    {
      id: uuidv4(), name: 'Тирамису', 
      description: 'Классический итальянский десерт', 
      price: 12.80, category: 'desserts', 
      image_url: '/images/tiramisu.jpg'
    },
    {
      id: uuidv4(), name: 'Мохито', 
      description: 'Освежающий коктейль с мятой и лаймом', 
      price: 8.50, category: 'drinks', 
      image_url: '/images/mojito.jpg'
    }
  ];

  const insertMenu = db.prepare(`INSERT INTO menu_items 
    (id, name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?, ?)`);
  
  menuItems.forEach(item => {
    insertMenu.run([item.id, item.name, item.description, item.price, item.category, item.image_url]);
  });
  insertMenu.finalize();

  // Добавление тестовых новостей
  const newsItems = [
    {
      id: uuidv4(),
      title: 'Открытие летней террасы!',
      content: 'Приглашаем насладиться ужином на нашей новой летней террасе с прекрасным видом.',
      image_url: '/images/terrace.jpg'
    },
    {
      id: uuidv4(),
      title: 'Специальное меню к сезону',
      content: 'Попробуйте наши новые блюда из сезонных продуктов от местных фермеров.',
      image_url: '/images/seasonal.jpg'
    }
  ];

  const insertNews = db.prepare(`INSERT INTO news 
    (id, title, content, image_url) VALUES (?, ?, ?, ?)`);
  
  newsItems.forEach(item => {
    insertNews.run([item.id, item.title, item.content, item.image_url]);
  });
  insertNews.finalize();
});

// Валидация белорусского номера телефона
function validateBelarusPhone(phone) {
  const phoneRegex = /^(\+?375|80)(29|25|44|33|17|16|15)(\d{7})$/;
  const cleanPhone = phone.replace(/\D/g, '');
  
  let normalizedPhone = cleanPhone;
  if (normalizedPhone.startsWith('80')) {
    normalizedPhone = '375' + normalizedPhone.substring(2);
  }
  
  return phoneRegex.test(normalizedPhone);
}

// Валидация email
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Middleware для проверки админ-доступа
function checkAdminAuth(req, res, next) {
  // В учебном проекте пропускаем всех на админ-панель
  next();
}

// Роуты API

// Регистрация пользователя
app.post('/api/register', (req, res) => {
  const { email, password, name, phone } = req.body;
  
  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'Неверный формат email' });
  }
  
  if (phone && !validateBelarusPhone(phone)) {
    return res.status(400).json({ error: 'Неверный формат номера телефона. Используйте белорусский номер в формате +375XXXXXXXXX' });
  }
  
  const userId = uuidv4();
  const hashedPassword = bcrypt.hashSync(password, 10);
  
  db.run(`INSERT INTO users (id, email, password, name, phone) VALUES (?, ?, ?, ?, ?)`,
    [userId, email, hashedPassword, name, phone],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Пользователь с таким email уже существует' });
        } else {
          res.status(500).json({ error: err.message });
        }
        return;
      }
      res.json({ userId, message: 'Пользователь успешно зарегистрирован' });
    });
});

// Вход пользователя
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  
  db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (user && bcrypt.compareSync(password, user.password)) {
      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          name: user.name, 
          email: user.email, 
          phone: user.phone,
          role: user.role 
        } 
      });
    } else {
      res.status(401).json({ error: 'Неверные учетные данные' });
    }
  });
});

// Получение профиля пользователя
app.get('/api/user/:id', (req, res) => {
  const { id } = req.params;
  
  db.get(`SELECT id, email, name, phone, role, created_at FROM users WHERE id = ?`, [id], (err, user) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!user) {
      res.status(404).json({ error: 'Пользователь не найден' });
      return;
    }
    
    res.json(user);
  });
});

// Обновление профиля пользователя
app.put('/api/user/:id', (req, res) => {
  const { id } = req.params;
  const { name, phone, email } = req.body;
  
  if (phone && !validateBelarusPhone(phone)) {
    return res.status(400).json({ error: 'Неверный формат номера телефона' });
  }
  
  if (email && !validateEmail(email)) {
    return res.status(400).json({ error: 'Неверный формат email' });
  }
  
  db.run(`UPDATE users SET name = ?, phone = ?, email = ? WHERE id = ?`,
    [name, phone, email, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ message: 'Профиль успешно обновлен' });
    });
});

// Получение истории заказов пользователя
app.get('/api/user/:id/orders', (req, res) => {
  const { id } = req.params;
  
  db.all(`SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC`, [id], (err, orders) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    const ordersWithItems = [];
    let processed = 0;
    
    if (orders.length === 0) {
      return res.json([]);
    }
    
    orders.forEach(order => {
      db.all(`SELECT oi.*, mi.name, mi.image_url 
              FROM order_items oi 
              JOIN menu_items mi ON oi.menu_item_id = mi.id 
              WHERE oi.order_id = ?`, [order.id], (err, items) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        ordersWithItems.push({ ...order, items });
        processed++;
        
        if (processed === orders.length) {
          res.json(ordersWithItems);
        }
      });
    });
  });
});

// Получение истории бронирований пользователя
app.get('/api/user/:id/reservations', (req, res) => {
  const { id } = req.params;
  
  db.all(`SELECT * FROM reservations WHERE user_id = ? ORDER BY created_at DESC`, [id], (err, reservations) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(reservations);
  });
});

// Получение отзывов пользователя
app.get('/api/user/:id/feedback', (req, res) => {
  const { id } = req.params;
  
  db.all(`SELECT * FROM feedback WHERE user_id = ? ORDER BY created_at DESC`, [id], (err, feedback) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(feedback);
  });
});

// Получение меню
app.get('/api/menu', (req, res) => {
  db.all(`SELECT * FROM menu_items WHERE available = true ORDER BY category, name`, 
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(rows);
    });
});

// Создание заказа
app.post('/api/orders', (req, res) => {
  const { user_id, customer_name, customer_email, customer_phone, items, delivery_address, notes } = req.body;
  const orderId = uuidv4();
  
  if (customer_phone && !validateBelarusPhone(customer_phone)) {
    return res.status(400).json({ error: 'Неверный формат номера телефона' });
  }
  
  const total_amount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  db.serialize(() => {
    const orderStmt = db.prepare(`INSERT INTO orders 
      (id, user_id, customer_name, customer_email, customer_phone, total_amount, delivery_address, notes) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    
    orderStmt.run([orderId, user_id, customer_name, customer_email, customer_phone, total_amount, delivery_address, notes], 
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        const itemStmt = db.prepare(`INSERT INTO order_items 
          (id, order_id, menu_item_id, quantity, price) VALUES (?, ?, ?, ?, ?)`);
        
        items.forEach(item => {
          itemStmt.run([uuidv4(), orderId, item.menu_item_id, item.quantity, item.price]);
        });
        
        itemStmt.finalize();
        res.json({ orderId, total_amount, message: 'Заказ успешно создан' });
      });
    
    orderStmt.finalize();
  });
});

// Проверка доступности бронирования
app.get('/api/reservations/availability', (req, res) => {
  const { date, time } = req.query;
  
  db.get(`SELECT * FROM restaurant_settings LIMIT 1`, (err, settings) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (time < settings.opening_time || time > settings.closing_time) {
      return res.json({ available: false, reason: 'Ресторан закрыт в это время' });
    }
    
    db.get(`SELECT COUNT(*) as count FROM reservations WHERE reservation_date = ? AND reservation_time = ? AND status IN ('pending', 'confirmed')`,
      [date, time], (err, result) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        const available = result.count < settings.max_tables;
        res.json({ 
          available, 
          availableTables: settings.max_tables - result.count,
          maxTables: settings.max_tables
        });
      });
  });
});

// Создание бронирования
app.post('/api/reservations', (req, res) => {
  const { user_id, customer_name, customer_email, customer_phone, reservation_date, reservation_time, guests, notes } = req.body;
  
  if (customer_phone && !validateBelarusPhone(customer_phone)) {
    return res.status(400).json({ error: 'Неверный формат номера телефона. Используйте белорусский номер в формате +375XXXXXXXXX' });
  }
  
  const reservationDate = new Date(reservation_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 1);
  
  if (reservationDate < today) {
    return res.status(400).json({ error: 'Нельзя забронировать стол на прошедшую дату' });
  }
  
  if (reservationDate > maxDate) {
    return res.status(400).json({ error: 'Нельзя забронировать стол более чем на год вперед' });
  }
  
  db.get(`SELECT * FROM restaurant_settings LIMIT 1`, (err, settings) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (guests > settings.max_guests_per_table) {
      return res.status(400).json({ error: `Максимальное количество гостей за одним столом: ${settings.max_guests_per_table}` });
    }
    
    if (guests < 1) {
      return res.status(400).json({ error: 'Количество гостей должно быть не менее 1' });
    }
    
    if (reservation_time < settings.opening_time || reservation_time > settings.closing_time) {
      return res.status(400).json({ error: `Ресторан работает с ${settings.opening_time} до ${settings.closing_time}` });
    }
    
    const reservationId = uuidv4();
    
    db.run(`INSERT INTO reservations 
      (id, user_id, customer_name, customer_email, customer_phone, reservation_date, reservation_time, guests, notes) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [reservationId, user_id, customer_name, customer_email, customer_phone, reservation_date, reservation_time, guests, notes],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ reservationId, message: 'Бронирование успешно создано' });
      });
  });
});

// Отправка отзыва
app.post('/api/feedback', (req, res) => {
  const { user_id, customer_name, customer_email, message, rating } = req.body;
  const feedbackId = uuidv4();
  
  db.run(`INSERT INTO feedback 
    (id, user_id, customer_name, customer_email, message, rating) 
    VALUES (?, ?, ?, ?, ?, ?)`,
    [feedbackId, user_id, customer_name, customer_email, message, rating],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ feedbackId, message: 'Отзыв успешно отправлен' });
    });
});

// Получение новостей
app.get('/api/news', (req, res) => {
  db.all(`SELECT * FROM news WHERE is_active = true ORDER BY created_at DESC`, 
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(rows);
    });
});

// Админские роуты

// Вход администратора
app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body;
  
  db.get(`SELECT * FROM users WHERE email = ? AND role = 'admin'`, [email], (err, user) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (user && bcrypt.compareSync(password, user.password)) {
      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          name: user.name, 
          email: user.email,
          role: user.role 
        } 
      });
    } else {
      res.status(401).json({ error: 'Неверные учетные данные' });
    }
  });
});

// Получение всех пользователей
app.get('/api/admin/users', (req, res) => {
  db.all(`SELECT id, email, name, phone, role, created_at FROM users ORDER BY created_at DESC`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Создание администратора
app.post('/api/admin/users', (req, res) => {
  const { email, password, name, phone } = req.body;
  
  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'Неверный формат email' });
  }
  
  if (phone && !validateBelarusPhone(phone)) {
    return res.status(400).json({ error: 'Неверный формат номера телефона' });
  }
  
  const userId = uuidv4();
  const hashedPassword = bcrypt.hashSync(password, 10);
  
  db.run(`INSERT INTO users (id, email, password, name, phone, role) VALUES (?, ?, ?, ?, ?, 'admin')`,
    [userId, email, hashedPassword, name, phone],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Пользователь с таким email уже существует' });
        } else {
          res.status(500).json({ error: err.message });
        }
        return;
      }
      res.json({ userId, message: 'Администратор успешно создан' });
    });
});

// Получение всех заказов (админ)
app.get('/api/admin/orders', (req, res) => {
  db.all(`SELECT * FROM orders ORDER BY created_at DESC`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Получение всех бронирований (админ)
app.get('/api/admin/reservations', (req, res) => {
  db.all(`SELECT * FROM reservations ORDER BY created_at DESC`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Получение всех отзывов (админ)
app.get('/api/admin/feedback', (req, res) => {
  db.all(`SELECT * FROM feedback ORDER BY created_at DESC`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Обновление статуса заказа
app.put('/api/admin/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  db.run(`UPDATE orders SET status = ? WHERE id = ?`, [status, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Статус заказа обновлен' });
  });
});

// Удаление заказа
app.delete('/api/admin/orders/:id', (req, res) => {
  const { id } = req.params;
  
  db.serialize(() => {
    db.run(`DELETE FROM order_items WHERE order_id = ?`, [id], function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      db.run(`DELETE FROM orders WHERE id = ?`, [id], function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ message: 'Заказ успешно удален' });
      });
    });
  });
});

// Обновление статуса бронирования
app.put('/api/admin/reservations/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  db.run(`UPDATE reservations SET status = ? WHERE id = ?`, [status, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Статус бронирования обновлен' });
  });
});

// Удаление бронирования
app.delete('/api/admin/reservations/:id', (req, res) => {
  const { id } = req.params;
  
  db.run(`DELETE FROM reservations WHERE id = ?`, [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Бронирование успешно удалено' });
  });
});

// Ответ на отзыв
app.put('/api/admin/feedback/:id/reply', (req, res) => {
  const { id } = req.params;
  const { reply_text } = req.body;
  
  db.run(`UPDATE feedback SET replied = true, reply_text = ? WHERE id = ?`, [reply_text, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Ответ на отзыв сохранен' });
  });
});

// Удаление отзыва
app.delete('/api/admin/feedback/:id', (req, res) => {
  const { id } = req.params;
  
  db.run(`DELETE FROM feedback WHERE id = ?`, [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Отзыв успешно удален' });
  });
});

// Получение всех блюд (админ)
app.get('/api/admin/menu', (req, res) => {
  db.all(`SELECT * FROM menu_items ORDER BY category, name`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Добавление нового блюда
app.post('/api/admin/menu', upload.single('image'), (req, res) => {
  const { name, description, price, category } = req.body;
  const image_url = req.file ? `/images/${req.file.filename}` : null;
  
  const menuId = uuidv4();
  
  db.run(`INSERT INTO menu_items (id, name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?, ?)`,
    [menuId, name, description, parseFloat(price), category, image_url],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ menuId, message: 'Блюдо успешно добавлено' });
    });
});

// Получение блюда по ID
app.get('/api/admin/menu/:id', (req, res) => {
  const { id } = req.params;
  
  db.get(`SELECT * FROM menu_items WHERE id = ?`, [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: 'Блюдо не найдено' });
      return;
    }
    
    res.json(row);
  });
});

// Обновление блюда
app.put('/api/admin/menu/:id', upload.single('image'), (req, res) => {
  const { id } = req.params;
  const { name, description, price, category, available } = req.body;
  
  let updateQuery = `UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, available = ?`;
  let params = [name, description, parseFloat(price), category, available === 'true'];
  
  if (req.file) {
    updateQuery += `, image_url = ?`;
    params.push(`/images/${req.file.filename}`);
  }
  
  updateQuery += ` WHERE id = ?`;
  params.push(id);
  
  db.run(updateQuery, params, function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Блюдо успешно обновлено' });
  });
});

// Удаление блюда
app.delete('/api/admin/menu/:id', (req, res) => {
  const { id } = req.params;
  
  db.run(`DELETE FROM menu_items WHERE id = ?`, [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Блюдо успешно удалено' });
  });
});

// Получение настроек ресторана
app.get('/api/admin/settings', (req, res) => {
  db.get(`SELECT * FROM restaurant_settings LIMIT 1`, (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(row);
  });
});

// Обновление настроек ресторана
app.put('/api/admin/settings', (req, res) => {
  const { opening_time, closing_time, max_tables, max_guests_per_table } = req.body;
  
  db.run(`UPDATE restaurant_settings SET opening_time = ?, closing_time = ?, max_tables = ?, max_guests_per_table = ?`,
    [opening_time, closing_time, max_tables, max_guests_per_table],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ message: 'Настройки успешно обновлены' });
    });
});

// Статическая раздача админ-панели
app.get('/admin', checkAdminAuth, (req, res) => {
  res.sendFile(join(__dirname, 'frontend', 'admin.html'));
});

// Все остальные GET запросы отправляем на index.html (для SPA)
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'frontend', 'index.html'));
});

// Обслуживание robots.txt
app.get('/robots.txt', (req, res) => {
    res.sendFile(join(__dirname, 'frontend', 'robots.txt'));
});

// Обслуживание sitemap.xml
app.get('/sitemap.xml', (req, res) => {
    res.sendFile(join(__dirname, 'frontend', 'sitemap.xml'));
});

// Обслуживание favicon
app.get('/favicon.ico', (req, res) => {
    res.sendFile(join(__dirname, 'frontend', 'images', 'favicon', 'favicon.ico'));
});

// Обслуживание apple-touch-icon
app.get('/apple-touch-icon.png', (req, res) => {
    res.sendFile(join(__dirname, 'frontend', 'images', 'favicon', 'apple-touch-icon.png'));
});

app.get('/apple-touch-icon-precomposed.png', (req, res) => {
    res.sendFile(join(__dirname, 'frontend', 'images', 'favicon', 'apple-touch-icon.png'));
});

app.listen(PORT, () => {
  console.log('=========================================');
  console.log('🍽️  Gourmet Restaurant Server Started!');
  console.log('=========================================');
  console.log(`📍 Server running on port ${PORT}`);
  console.log(`📍 Admin panel: /admin`);
  console.log('🔑 Admin Credentials:');
  console.log('   Email: admin@restaurant.com');
  console.log('   Password: admin123');
  console.log('=========================================');
});
