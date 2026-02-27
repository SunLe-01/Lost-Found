import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

const DB_PATH = path.join(import.meta.dirname, '..', 'data', 'campus_lost_found.db');

// Ensure data directory exists
import fs from 'fs';
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    security_question TEXT DEFAULT '',
    security_answer TEXT DEFAULT '',
    role TEXT DEFAULT 'student' CHECK(role IN ('student', 'teacher', 'admin')),
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'disabled')),
    created_at DATETIME DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT '其他',
    type TEXT NOT NULL CHECK(type IN ('lost', 'found')),
    location TEXT DEFAULT '',
    detail_location TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    contact_name TEXT DEFAULT '',
    contact_info TEXT DEFAULT '',
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'published', 'found', 'archived', 'rejected')),
    user_id INTEGER,
    lost_time DATETIME DEFAULT '',
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    views INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    UNIQUE(user_id, item_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    type TEXT DEFAULT 'system' CHECK(type IN ('system', 'item', 'message')),
    is_read INTEGER DEFAULT 0,
    related_item_id INTEGER,
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (related_item_id) REFERENCES items(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    status TEXT DEFAULT 'draft' CHECK(status IN ('published', 'draft')),
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS announcement_reads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    announcement_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT (datetime('now', 'localtime')),
    UNIQUE(announcement_id, user_id),
    FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// Migration: add avatar_url column if missing
try {
  db.prepare("SELECT avatar_url FROM users LIMIT 1").get();
} catch {
  db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT ''");
}

// Migration: add security_question and security_answer columns if missing
try {
  db.prepare("SELECT security_question FROM users LIMIT 1").get();
} catch {
  db.exec("ALTER TABLE users ADD COLUMN security_question TEXT DEFAULT ''");
  db.exec("ALTER TABLE users ADD COLUMN security_answer TEXT DEFAULT ''");
}

// Seed data - only insert if tables are empty
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };

if (userCount.count === 0) {
  const insertUser = db.prepare(`
    INSERT INTO users (username, password, name, email, role, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const hash = (pw: string) => bcrypt.hashSync(pw, 10);

  const seedUsers = db.transaction(() => {
    // Admin account
    insertUser.run('admin', hash('admin123'), '系统管理员', 'admin@edu.cn', 'admin', 'active', '2023-01-01 00:00:00');
    // Student accounts
    insertUser.run('2021001234', hash('123456'), '张伟', 'zhangwei@stu.edu.cn', 'student', 'active', '2023-09-01 10:00:00');
    insertUser.run('2022005511', hash('123456'), '王建国', 'wangjg_s@stu.edu.cn', 'student', 'active', '2023-10-12 14:30:00');
    insertUser.run('2023000889', hash('123456'), '赵敏', 'zhaomin_new@stu.edu.cn', 'student', 'active', '2024-01-15 09:00:00');
    insertUser.run('2021003456', hash('123456'), '李同学', 'litx@stu.edu.cn', 'student', 'active', '2023-09-05 11:00:00');
    insertUser.run('2022007890', hash('123456'), '吴同学', 'wutx@stu.edu.cn', 'student', 'active', '2023-10-20 16:00:00');
    insertUser.run('2023001122', hash('123456'), '陈同学', 'chentx@stu.edu.cn', 'student', 'active', '2024-02-01 08:30:00');
    insertUser.run('2021009999', hash('123456'), '张同学', 'zhangtx@stu.edu.cn', 'student', 'active', '2023-09-10 13:00:00');
    // Teacher accounts
    insertUser.run('TEA2015099', hash('123456'), '李芳', 'lifang_tea@edu.cn', 'teacher', 'disabled', '2023-08-15 09:00:00');
    insertUser.run('TEA2018055', hash('123456'), '王老师', 'wangls@edu.cn', 'teacher', 'active', '2023-08-20 10:00:00');
  });

  seedUsers();
  console.log('✅ Seeded 10 users (including 1 admin)');
}

const itemCount = db.prepare('SELECT COUNT(*) as count FROM items').get() as { count: number };

if (itemCount.count === 0) {
  const insertItem = db.prepare(`
    INSERT INTO items (title, description, category, type, location, detail_location, image_url, contact_name, contact_info, status, user_id, lost_time, created_at, views)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedItems = db.transaction(() => {
    insertItem.run(
      '黑色索尼头戴式耳机', '索尼WH-1000XM4，黑色，左耳罩有轻微划痕', '电子产品', 'lost',
      '图书馆', '三楼阅览室 A区', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBFOd7Y1yv6O92j0OvEeFor_Ebw-QGx4WP1zYoAD6aat8FXsjBj8uZZ6nHtw39HTQeBx4yAfHTVST7xcBzlms_ZD1XW_yJ49x0Q08B8Z4nMEk5Wg0VY_r6CwU9xyX7jN51MzXQ_NZwni4r6rNpE86tfBtU-76l4l3TxJqPBVIOx6GPHvjCNnQ7JJVmTEI9xiCmO15qr0bdtnLNvF9b8TNztHIYkWK3NQtSgcrflhvnl2Q1Y0zSEWNQ99CqiVqG5HxkHVFkpSRGB2Q',
      '李同学', '13800001111', 'published', 5, '2024-10-24 14:30:00', '2024-10-24 14:35:00', 156
    );
    insertItem.run(
      '校园一卡通 (张伟)', '蓝色校园卡，卡号尾号3456', '证件/校园卡', 'found',
      '食堂', '第二食堂一楼回收处', 'https://lh3.googleusercontent.com/aida-public/AB6AXuA751oKjGiGvVRpb6PRZja7KgNwHP6fD05JWVjziNdZPCtCXVWDqLJE7qMJxGlBykCKaI4ctznnqx3u-9jgjE9_sso6R0vIbLOSqJxPwTDndE6DGeNc043l3lk76XC8XISPQdv6KaaTMVKYl_pfJFmPKc1yiheI06qVCxTU9-0-czjSQYyvlYDdQnNf2g_WdO80yovvx_M-NqOvHJLznCkwRAQx69TIWXj5FYSNNluAuzDwSeV5-PUiPy3S4omvVT8GeUYL7P-Rng',
      '王老师', '13800002222', 'published', 10, '2024-10-24 12:00:00', '2024-10-24 12:05:00', 89
    );
    insertItem.run(
      '宿舍钥匙 (带蓝色挂件)', '两把钥匙，有蓝色小熊挂件', '钥匙', 'found',
      '操场', '看台 B区', 'https://lh3.googleusercontent.com/aida-public/AB6AXuD6ekMWu9ZQLpaHaeFqM3Sz3T2iaOcD7qgVWLKtG1Uu6Rwmo65oLGt1tpg0jvL1sNuBoSCqApSgsa_kVf00aybJmILZ6PvTrVkncHiIH6aJZ48AsXhQJORunxwRHcseEWviNEgoGQyPBApwU5OVst7vPsaVqp9Vsq9n7LJXd399BRM56veiIFTX4X9GTY64H9IJ2K7KRkrXRr2pVrH1oEfZSsFBTmkrklhW4LTu_0ABBARErzeitL9lqmTFhRlW9ON4mw4TqcP3rA',
      '安保处', '保卫科电话', 'published', 10, '2024-10-23 18:00:00', '2024-10-23 18:10:00', 67
    );
    insertItem.run(
      '《高等数学》下册教材', '同济大学版，第七版，封面有折痕', '书包/文具', 'lost',
      '教学楼', '405 教室', '',
      '陈同学', '13800003333', 'published', 7, '2024-10-23 10:00:00', '2024-10-23 10:15:00', 45
    );
    insertItem.run(
      '米色折叠雨伞', '全自动折叠伞，米色，伞柄有木质手柄', '雨伞/衣物', 'found',
      '实验楼', '大厅门口', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAnwTuB9Gk1-krzQzZv1m1CiAg1QlreoOdaUrMt_AplVI06BXeh7yDId0TFcdXtLKkd1zgVLsRdIltitDiddmAyy4EfyQBkr7HNyOoDONW-FN_DzpzmTRawcuKEt8LnpZHxxXV5DR2izn1ZHOO9toTugZs8ohLuaOhuRstnAh9aM6tAY6uprMnag5Ob__RhIlEZcwVd2ap88sLU7-haVo0Ssp-TQLG9BrY3jVpjjUY_8OXINcfk3bXyy2PphW3ru-gxMvBjYcm70w',
      '赵同学', '13800004444', 'published', 4, '2024-10-22 17:00:00', '2024-10-22 17:20:00', 34
    );
    insertItem.run(
      'AirPods Pro 充电仓', '白色AirPods Pro充电盒，有刻字"WYX"', '电子产品', 'lost',
      '操场', '篮球场看台', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBF2qmS3u3Dqw5HxYnq-a0iPE2k7n1fA0kriJCYyTVseZaTjSgTfHAWtCreY-zqGDvaI4lo_kKpjPRZN3iLCVcR7irJTgWUytWH8GBcEls2dS0GWdmwatb9Z76zFzpoYyPg_i8uQp90ok9WTCrYo8ibjti1MTeYuCRpLzUz7FZOzoo974XXrDA_FYTI6hd_Pw4l9WsYGRcwT9prkr9TVEB0wY6nDaxHZQfQX2I0nvL-UtVmO3nXnE_iFxic5ZPrUIjcD6fViD7FpA',
      '吴同学', '13800005555', 'published', 6, '2024-10-21 16:00:00', '2024-10-21 16:30:00', 112
    );
    insertItem.run(
      '黑色保温杯', '500ml黑色不锈钢保温杯，底部有贴纸', '其他', 'found',
      '自习室', '201', '',
      '值日生', '自习室管理处', 'published', 10, '2024-10-20 15:00:00', '2024-10-20 15:10:00', 28
    );
    insertItem.run(
      '棕色皮质钱包', '棕色真皮钱包，内有现金和证件', '钱包/卡包', 'lost',
      '校门口', '超市附近', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDax6vOTQWLUk4LbxLxKxt3D1fNPuCXviOUS5jCE_rYbmPcoQDNRqTFK1S_Dj4h80xvTTq76JGdxT8R6Gw_ULy23LarCczg8NC9FKDmoQShuRdIInOZidJ-V2uyljAWj9nY4-FUdnrYZDV3pbqCXEVF_TR3BcoTuIf7CCRUSRN9H5rzp0FPe3moSBL3g0uJCKXb-JfQkUauiBjg53iNvfrfN3krmdykkWs0-k1Rj4nMHwIH_5CVuaFAZsoWiH4NKxIvzL1idyrUVw',
      '张同学', '13800006666', 'published', 8, '2024-10-20 12:00:00', '2024-10-20 12:20:00', 198
    );
    // Pending review items
    insertItem.run(
      'MacBook Pro 14寸 银色', '图书馆2楼自习室，带一个黑色保护壳，键盘上有贴纸', '电子产品', 'lost',
      '图书馆', '2楼自习室', 'https://lh3.googleusercontent.com/aida-public/AB6AXuC9x1Ll0xqWF9T_dL-qcmMQqMad__6v_2vBFlki1Se-X8GdCrULhcdejuXRfRyORR1g9TCHYEFJFYchXJenlsefgzNgMzW12Tzru-mBREVamjH5JlrIkSlHs4XI3nIyNbooOyiMRbdYkxg9pnZ16u6R1QFE7woc8vnDco4NbQqhCdV9zPo5DDJXTj6qlyt-PjCBHLENtqbdGH6LNFQOde7cR7u0ir6fsaFuJHUBhipASVAFwCj506YuYnySoCz4rxU_kHE2OvKl9vs',
      '张同学', '13800007777', 'pending', 8, '2024-10-24 10:15:00', '2024-10-24 10:20:00', 0
    );
    insertItem.run(
      'Apple Watch S8', '信息不全且上传了无关图片', '电子产品', 'lost',
      '未知', '', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAcCHUAxKuM1N-TE1sHGJrQzIWGq907ot2gPqKez19_5Mg-dmKZ5PViSatQHt2PykO2C5DjKzXV-9OiwlRda_wOIDOnmVmsHZmWQgH51WBZ_gfKNGX46fVrcVcPnHaTSNoGrlY1--Bkl7dESL9YHCgW-zcoo2AVDF6j8A0dqOxM1PZf7ZlDiLY33pEfFUTLP1VVgvIRT6sBG__PLU89CRpFHDu43Pquc2_G9i2pZwEvTCrPDq1Cq5SoFdc-gUZvP6MqftgS4LhSflg',
      '匿名用户', '', 'rejected', null, '2024-10-21 18:10:00', '2024-10-21 18:15:00', 0
    );
    // Archived/found items
    insertItem.run(
      '黑色真皮钥匙包', '食堂三楼拾得，内含三把钥匙', '钥匙', 'found',
      '食堂', '三楼', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCbKVy7rhBPPw4q02nGYbKl_48dRUuRYECqVlHCpJWlPdoKGxCF3H4ZtWMOiC_x-jjfKHdln7eFBEFHUovZN9Xn3-k5tH9Ht9z205hUyuGpJqkktNgywOSMHAXjpN6CBlrhzmI6GJLC9KIOAsSwShShgxwI07nbx281iuulWt3ClihR70iQVWm_iN83r1ji7IM4mRZmSi32DkXN4bR6d99OjYerUKBVc-pyZTEVZXuVt3dEoGKQTiDVOnFzoyO0vwVa8_uxJp-w7fI',
      '李管理员', '管理处', 'published', 1, '2024-10-23 15:40:00', '2024-10-23 15:45:00', 45
    );
    insertItem.run(
      '棕色钱包 (含身份证)', '操场看台发现，已物归原主', '钱包/卡包', 'found',
      '操场', '看台', 'https://lh3.googleusercontent.com/aida-public/AB6AXuB9wArHk8w_ZLFykQBn0sr65ktTNIRAl81Zn_XiwMMN9j18tx_OXv0RJvC0xFWrY1XsgkJFZizvzR_veXXWKZMN9VrkhKBusH-JAGWwqTZIgGuc3KHPl19iQPYg4n4xW2j8L_8x9nB1G9yiygJEsIT3XxKqvG4BmXEFjammTkvTqSUt-3lPahVThOmLT75riHqnFrMp5qFvyPf_pyuBIwter6rb5pLhobwmYVru6lhIe-wJMaXbz1hac04h62_5P6EDp9ijA5Cicwc',
      '王老师', '管理处', 'archived', 10, '2024-10-22 09:20:00', '2024-10-22 09:30:00', 320
    );
  });

  seedItems();
  console.log('✅ Seeded 12 items');
}

// Seed default settings
const settingsCount = (db.prepare('SELECT COUNT(*) as count FROM settings').get() as any).count;
if (settingsCount === 0) {
  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  insertSetting.run('site_name', '校园失物招领平台');
  insertSetting.run('contact_email', 'admin@campus.edu.cn');
  insertSetting.run('contact_phone', '0571-88888888');
}

export default db;
