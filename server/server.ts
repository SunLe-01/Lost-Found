import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import db from './db.js';

const app = express();
const PORT = 3001;

// Uploads directory
const UPLOADS_DIR = path.join(import.meta.dirname, '..', 'data', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer config
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname);
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e6) + ext;
        cb(null, uniqueName);
    },
});
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (/^image\/(jpeg|png|gif|webp)$/.test(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('仅支持 JPG/PNG/GIF/WEBP 格式'));
        }
    },
});

app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use('/uploads', express.static(UPLOADS_DIR));

// ==================== AUTH ====================

// Admin login
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ? AND role = ?').get(username, 'admin') as any;
    if (user && bcrypt.compareSync(password, user.password)) {
        res.json({ success: true, user: { id: user.id, name: user.name, role: user.role } });
    } else {
        res.status(401).json({ success: false, message: '用户名或密码错误，或非管理员账号' });
    }
});

// User login
app.post('/api/auth/user-login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
    if (user && bcrypt.compareSync(password, user.password)) {
        if (user.status === 'disabled') {
            return res.status(403).json({ success: false, message: '该账号已被禁用，请联系管理员' });
        }
        res.json({ success: true, user: { id: user.id, name: user.name, role: user.role, username: user.username, avatar_url: user.avatar_url || '' } });
    } else {
        res.status(401).json({ success: false, message: '学号/教工号或密码错误' });
    }
});

// User register
app.post('/api/auth/register', (req, res) => {
    const { username, password, name, email, role, security_question, security_answer } = req.body;
    if (!username || !password || !name) {
        return res.status(400).json({ success: false, message: '请填写必要信息' });
    }
    if (!security_question || !security_answer) {
        return res.status(400).json({ success: false, message: '请设置安全问题' });
    }
    try {
        const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (existing) {
            return res.status(409).json({ success: false, message: '该学号/教工号已注册' });
        }
        const result = db.prepare(
            'INSERT INTO users (username, password, name, email, role, security_question, security_answer) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(username, bcrypt.hashSync(password, 10), name, email || '', role || 'student', security_question, security_answer.toLowerCase());
        res.json({ success: true, userId: result.lastInsertRowid });
    } catch (err: any) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Get security question for password reset
app.post('/api/auth/get-question', (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ success: false, message: '请输入学号/教工号' });
    const user = db.prepare('SELECT security_question FROM users WHERE username = ?').get(username) as any;
    if (!user) return res.status(404).json({ success: false, message: '该账号不存在' });
    if (!user.security_question) return res.status(400).json({ success: false, message: '该账号未设置安全问题，请联系管理员重置密码' });
    res.json({ success: true, question: user.security_question });
});

// Reset password with security answer
app.post('/api/auth/reset-password', (req, res) => {
    const { username, security_answer, new_password } = req.body;
    if (!username || !security_answer || !new_password) return res.status(400).json({ success: false, message: '参数不完整' });
    if (new_password.length < 6) return res.status(400).json({ success: false, message: '新密码至少6位' });
    const user = db.prepare('SELECT id, security_answer FROM users WHERE username = ?').get(username) as any;
    if (!user) return res.status(404).json({ success: false, message: '该账号不存在' });
    if (user.security_answer.toLowerCase() !== security_answer.toLowerCase()) {
        return res.status(400).json({ success: false, message: '安全问题回答错误' });
    }
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(bcrypt.hashSync(new_password, 10), user.id);
    res.json({ success: true, message: '密码重置成功' });
});

// ==================== USERS ====================

// Get users list
app.get('/api/users', (req, res) => {
    const { search, status, role, page = '1', limit = '10' } = req.query;
    let query = 'SELECT id, username, name, email, avatar_url, role, status, created_at FROM users WHERE role != ?';
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE role != ?';
    const params: any[] = ['admin'];
    const countParams: any[] = ['admin'];

    if (search) {
        const searchClause = ' AND (name LIKE ? OR username LIKE ? OR email LIKE ?)';
        const searchVal = `%${search}%`;
        query += searchClause;
        countQuery += searchClause;
        params.push(searchVal, searchVal, searchVal);
        countParams.push(searchVal, searchVal, searchVal);
    }
    if (status && status !== '全部') {
        const statusMap: Record<string, string> = { '活跃': 'active', '已禁用': 'disabled' };
        const statusVal = statusMap[status as string] || status;
        query += ' AND status = ?';
        countQuery += ' AND status = ?';
        params.push(statusVal);
        countParams.push(statusVal);
    }
    if (role && role !== '全部') {
        const roleMap: Record<string, string> = { '学生': 'student', '教职工': 'teacher' };
        const roleVal = roleMap[role as string] || role;
        query += ' AND role = ?';
        countQuery += ' AND role = ?';
        params.push(roleVal);
        countParams.push(roleVal);
    }

    const total = (db.prepare(countQuery).get(...countParams) as any).total;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const users = db.prepare(query).all(...params);
    res.json({ users, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
});

// Add user
app.post('/api/users', (req, res) => {
    const { username, password, name, email, role } = req.body;
    try {
        const result = db.prepare(
            'INSERT INTO users (username, password, name, email, role) VALUES (?, ?, ?, ?, ?)'
        ).run(username, bcrypt.hashSync(password || '123456', 10), name, email || '', role || 'student');
        res.json({ success: true, userId: result.lastInsertRowid });
    } catch (err: any) {
        if (err.message.includes('UNIQUE')) {
            res.status(409).json({ success: false, message: '该学号/教工号已存在' });
        } else {
            res.status(500).json({ success: false, message: err.message });
        }
    }
});

// Toggle user status
app.put('/api/users/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
    res.json({ success: true });
});

// ==================== ITEMS ====================

// Get items list
app.get('/api/items', (req, res) => {
    const { search, status, type, category, location, time_range, page = '1', limit = '10', user_id } = req.query;
    let query = 'SELECT items.*, users.name as publisher_name FROM items LEFT JOIN users ON items.user_id = users.id WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) as total FROM items WHERE 1=1';
    const params: any[] = [];
    const countParams: any[] = [];

    if (search) {
        const searchClause = ' AND (items.title LIKE ? OR items.description LIKE ?)';
        const searchVal = `%${search}%`;
        query += searchClause;
        countQuery += ' AND (title LIKE ? OR description LIKE ?)';
        params.push(searchVal, searchVal);
        countParams.push(searchVal, searchVal);
    }
    if (status) {
        if (status === 'active') {
            query += ' AND items.status IN (?, ?)';
            countQuery += ' AND status IN (?, ?)';
            params.push('pending', 'published');
            countParams.push('pending', 'published');
        } else {
            query += ' AND items.status = ?';
            countQuery += ' AND status = ?';
            params.push(status);
            countParams.push(status);
        }
    }
    if (type) {
        query += ' AND items.type = ?';
        countQuery += ' AND type = ?';
        params.push(type);
        countParams.push(type);
    }
    if (category) {
        query += ' AND items.category = ?';
        countQuery += ' AND category = ?';
        params.push(category);
        countParams.push(category);
    }
    if (user_id) {
        query += ' AND items.user_id = ?';
        countQuery += ' AND user_id = ?';
        params.push(user_id);
        countParams.push(user_id);
    }
    if (location) {
        query += ' AND items.location = ?';
        countQuery += ' AND location = ?';
        params.push(location);
        countParams.push(location);
    }
    if (time_range) {
        const rangeMap: Record<string, string> = {
            'today': "date(items.created_at) = date('now', 'localtime')",
            '3days': "items.created_at >= datetime('now', '-3 days', 'localtime')",
            '7days': "items.created_at >= datetime('now', '-7 days', 'localtime')",
            '30days': "items.created_at >= datetime('now', '-30 days', 'localtime')",
        };
        const rangeMapCount: Record<string, string> = {
            'today': "date(created_at) = date('now', 'localtime')",
            '3days': "created_at >= datetime('now', '-3 days', 'localtime')",
            '7days': "created_at >= datetime('now', '-7 days', 'localtime')",
            '30days': "created_at >= datetime('now', '-30 days', 'localtime')",
        };
        const clause = rangeMap[time_range as string];
        const clauseCount = rangeMapCount[time_range as string];
        if (clause) {
            query += ' AND ' + clause;
            countQuery += ' AND ' + clauseCount;
        }
    }

    const total = (db.prepare(countQuery).get(...countParams) as any).total;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    // 排序
    const sortParam = req.query.sort as string;
    if (sortParam === 'oldest') {
        query += ' ORDER BY items.created_at ASC';
    } else if (sortParam === 'most_viewed') {
        query += ' ORDER BY items.views DESC, items.created_at DESC';
    } else {
        query += ' ORDER BY items.created_at DESC';
    }
    query += ' LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const items = db.prepare(query).all(...params);
    res.json({ items, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
});

// Create item
app.post('/api/items', (req, res) => {
    const { title, description, category, type, location, detail_location, image_url, contact_name, contact_info, user_id, lost_time } = req.body;
    if (!title || !type) {
        return res.status(400).json({ success: false, message: '请填写物品名称和类型' });
    }
    if (user_id) {
        const u = db.prepare('SELECT status FROM users WHERE id = ?').get(user_id) as any;
        if (u?.status === 'disabled') return res.status(403).json({ success: false, message: '您的账号已被禁用，无法发布内容' });
    }
    try {
        const result = db.prepare(`
      INSERT INTO items (title, description, category, type, location, detail_location, image_url, contact_name, contact_info, status, user_id, lost_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(title, description || '', category || '其他', type, location || '', detail_location || '', image_url || '', contact_name || '', contact_info || '', user_id || null, lost_time || '');
        res.json({ success: true, itemId: result.lastInsertRowid });
    } catch (err: any) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Get single item by ID
app.get('/api/items/:id', (req, res) => {
    const { id } = req.params;
    const item = db.prepare(
        'SELECT items.*, users.name as publisher_name FROM items LEFT JOIN users ON items.user_id = users.id WHERE items.id = ?'
    ).get(id) as any;
    if (!item) {
        return res.status(404).json({ success: false, message: 'Item not found' });
    }
    res.json(item);
});

// Update item status
app.put('/api/items/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const item = db.prepare('SELECT id, title, user_id, status as old_status FROM items WHERE id = ?').get(id) as any;
    if (!item) return res.status(404).json({ success: false, message: '物品不存在' });
    db.prepare('UPDATE items SET status = ? WHERE id = ?').run(status, id);

    // Push notification to item publisher on status change
    if (item.user_id) {
        const statusLabels: Record<string, string> = {
            published: '审核通过',
            rejected: '审核未通过',
            found: '已认领',
            archived: '已归档',
        };
        const label = statusLabels[status];
        if (label) {
            const title = `物品状态更新：${label}`;
            const content = `您发布的「${item.title}」${label}${status === 'rejected' ? '，如有疑问请联系管理员' : ''}`;
            db.prepare('INSERT INTO notifications (user_id, title, content, type, related_item_id) VALUES (?, ?, ?, ?, ?)')
              .run(item.user_id, title, content, 'item', id);
        }
    }

    // 审核通过时，自动匹配并通知相关用户
    if (status === 'published') {
        try {
            const source = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as any;
            if (source) {
                const oppositeType = source.type === 'lost' ? 'found' : 'lost';
                const candidates = db.prepare(
                    `SELECT items.*, users.name as publisher_name FROM items
                     LEFT JOIN users ON items.user_id = users.id
                     WHERE items.type = ? AND items.status = 'published' AND items.id != ?`
                ).all(oppositeType, id) as any[];

                const sourceWords = extractWords(source.title + ' ' + (source.description || ''));
                const sourceTime = new Date(source.lost_time || source.created_at).getTime();

                const matches = candidates.map(c => {
                    let score = 0;
                    if (c.category === source.category) score += 40;
                    if (c.location && source.location) {
                        if (c.location === source.location) score += 25;
                        else if (c.location.includes(source.location) || source.location.includes(c.location)) score += 15;
                    }
                    if (c.detail_location && source.detail_location && c.detail_location === source.detail_location) score += 5;
                    const cTime = new Date(c.lost_time || c.created_at).getTime();
                    const daysDiff = Math.abs(cTime - sourceTime) / (1000 * 60 * 60 * 24);
                    if (daysDiff <= 3) score += 20;
                    else if (daysDiff <= 7) score += 10;
                    const cWords = extractWords(c.title + ' ' + (c.description || ''));
                    const overlap = sourceWords.filter((w: string) => cWords.includes(w)).length;
                    const maxOverlap = Math.max(sourceWords.length, cWords.length, 1);
                    score += Math.round((overlap / maxOverlap) * 15);
                    return { ...c, score };
                }).filter(m => m.score > 30).sort((a: any, b: any) => b.score - a.score).slice(0, 3);

                const typeLabel = source.type === 'lost' ? '寻物启事' : '招领信息';
                const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, content, type, related_item_id) VALUES (?, ?, ?, ?, ?)');
                for (const m of matches) {
                    if (m.user_id && m.user_id !== source.user_id) {
                        insertNotif.run(
                            m.user_id,
                            '发现可能匹配的物品',
                            `有一条新的${typeLabel}「${source.title}」与您发布的「${m.title}」可能匹配，请查看详情`,
                            'item',
                            source.id
                        );
                    }
                }
                // 也通知发布者
                if (matches.length > 0 && source.user_id) {
                    insertNotif.run(
                        source.user_id,
                        '发现可能匹配的物品',
                        `您发布的「${source.title}」已找到 ${matches.length} 条可能匹配的信息，请查看详情`,
                        'item',
                        source.id
                    );
                }
            }
        } catch (e) { /* 匹配通知失败不影响主流程 */ }
    }
    res.json({ success: true });
});

// Update item content
app.put('/api/items/:id', (req, res) => {
    const { id } = req.params;
    const { title, description, category, type, location, detail_location, lost_time, image_url, contact_name, contact_info } = req.body;
    if (!title?.trim() || !category || !location) {
        return res.status(400).json({ success: false, message: '缺少必填字段' });
    }
    const item = db.prepare('SELECT id, user_id FROM items WHERE id = ?').get(id) as any;
    if (!item) return res.status(404).json({ success: false, message: '物品不存在' });
    db.prepare(`UPDATE items SET title=?, description=?, category=?, type=?, location=?, detail_location=?, lost_time=?, image_url=?, contact_name=?, contact_info=?, status='pending' WHERE id=?`)
      .run(title, description || '', category, type, location, detail_location || '', lost_time || '', image_url || '', contact_name || '', contact_info || '', id);

    // Notify publisher that item is back to pending review
    if (item.user_id) {
        db.prepare('INSERT INTO notifications (user_id, title, content, type, related_item_id) VALUES (?, ?, ?, ?, ?)')
          .run(item.user_id, '物品信息已修改', `「${title}」已修改，需重新审核`, 'item', id);
    }
    res.json({ success: true });
});

// Delete item
app.delete('/api/items/:id', (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM items WHERE id = ?').run(id);
    res.json({ success: true });
});

// Increment view count
app.put('/api/items/:id/view', (req, res) => {
    const { id } = req.params;
    db.prepare('UPDATE items SET views = views + 1 WHERE id = ?').run(id);
    res.json({ success: true });
});

// ==================== COMMENTS ====================

app.get('/api/items/:id/comments', (req, res) => {
    const { id } = req.params;
    const comments = db.prepare(`
        SELECT c.id, c.content, c.created_at, c.user_id,
               u.name AS user_name, u.avatar_url
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        WHERE c.item_id = ?
        ORDER BY c.created_at DESC
    `).all(id);
    res.json({ success: true, comments });
});

app.post('/api/items/:id/comments', (req, res) => {
    const { id } = req.params;
    const { user_id, content } = req.body;
    if (!user_id || !content?.trim()) {
        return res.status(400).json({ success: false, message: '评论内容不能为空' });
    }
    const user = db.prepare('SELECT id, status FROM users WHERE id = ?').get(user_id) as any;
    if (!user) return res.status(401).json({ success: false, message: '用户不存在' });
    if (user.status === 'disabled') return res.status(403).json({ success: false, message: '您的账号已被禁用，无法发表评论' });
    const item = db.prepare('SELECT id FROM items WHERE id = ?').get(id);
    if (!item) return res.status(404).json({ success: false, message: '物品不存在' });
    db.prepare('INSERT INTO comments (item_id, user_id, content) VALUES (?, ?, ?)').run(id, user_id, content.trim());
    res.json({ success: true });
});

// ==================== ITEM MATCHING ====================

app.get('/api/items/:id/matches', (req, res) => {
    const { id } = req.params;
    const source = db.prepare(
        'SELECT * FROM items WHERE id = ?'
    ).get(id) as any;
    if (!source) return res.status(404).json({ success: false, message: '物品不存在' });

    // Find opposite type items that are still active
    const oppositeType = source.type === 'lost' ? 'found' : 'lost';
    const candidates = db.prepare(
        `SELECT items.*, users.name as publisher_name FROM items
         LEFT JOIN users ON items.user_id = users.id
         WHERE items.type = ? AND items.status = 'published' AND items.id != ?`
    ).all(oppositeType, id) as any[];

    const sourceWords = extractWords(source.title + ' ' + (source.description || ''));
    const sourceTime = new Date(source.lost_time || source.created_at).getTime();

    const scored = candidates.map(c => {
        let score = 0;

        // Category match: +40
        if (c.category === source.category) score += 40;

        // Location match: +25 (exact), +15 (partial)
        if (c.location && source.location) {
            if (c.location === source.location) score += 25;
            else if (c.location.includes(source.location) || source.location.includes(c.location)) score += 15;
        }
        if (c.detail_location && source.detail_location && c.detail_location === source.detail_location) score += 5;

        // Time proximity: +20 (within 3 days), +10 (within 7 days)
        const cTime = new Date(c.lost_time || c.created_at).getTime();
        const daysDiff = Math.abs(cTime - sourceTime) / (1000 * 60 * 60 * 24);
        if (daysDiff <= 3) score += 20;
        else if (daysDiff <= 7) score += 10;

        // Keyword overlap: up to +15
        const cWords = extractWords(c.title + ' ' + (c.description || ''));
        const overlap = sourceWords.filter(w => cWords.includes(w)).length;
        const maxOverlap = Math.max(sourceWords.length, cWords.length, 1);
        score += Math.round((overlap / maxOverlap) * 15);

        return { ...c, score };
    });

    // Filter score > 20 and sort descending, return top 5
    const matches = scored.filter(m => m.score > 20).sort((a, b) => b.score - a.score).slice(0, 5);
    res.json({ success: true, matches });
});

function extractWords(text: string): string[] {
    if (!text) return [];
    // Remove common stop words and split by non-Chinese/non-alphanumeric chars
    // For Chinese: extract individual characters and 2-char bigrams
    const cleaned = text.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, ' ').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    const words: string[] = [];
    for (const part of parts) {
        if (/^[a-zA-Z0-9]+$/.test(part)) {
            words.push(part.toLowerCase());
        } else {
            // Chinese: extract bigrams
            for (let i = 0; i < part.length; i++) {
                words.push(part[i]);
                if (i < part.length - 1) words.push(part[i] + part[i + 1]);
            }
        }
    }
    // Deduplicate
    return [...new Set(words)];
}

// ==================== UPLOAD ====================

app.post('/api/upload', upload.single('file'), (req, res) => {
    const file = req.file;
    if (!file) {
        return res.status(400).json({ success: false, message: '未选择文件' });
    }
    res.json({ success: true, url: `/uploads/${file.filename}` });
});

// ==================== CATEGORIES ====================

app.get('/api/categories', (_req, res) => {
    const categories = db.prepare(
        "SELECT DISTINCT category FROM items WHERE category != '' ORDER BY category"
    ).all() as any[];
    res.json({ categories: categories.map((c: any) => c.category) });
});

app.get('/api/locations', (_req, res) => {
    const locations = db.prepare(
        "SELECT DISTINCT location FROM items WHERE location != '' ORDER BY location"
    ).all() as any[];
    res.json({ locations: locations.map((l: any) => l.location) });
});

// ==================== STATS ====================

app.get('/api/stats', (_req, res) => {
    const totalUsers = (db.prepare('SELECT COUNT(*) as count FROM users WHERE role != ?').get('admin') as any).count;
    const totalItems = (db.prepare('SELECT COUNT(*) as count FROM items').get() as any).count;
    const pendingItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE status = 'pending'").get() as any).count;
    const publishedItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE status = 'published'").get() as any).count;
    const foundItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE status IN ('found', 'archived')").get() as any).count;
    const lostItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE type = 'lost'").get() as any).count;
    const foundTypeItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE type = 'found'").get() as any).count;
    const todayItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE date(created_at) = date('now', 'localtime')").get() as any).count;
    const rejectedItems = (db.prepare("SELECT COUNT(*) as count FROM items WHERE status = 'rejected'").get() as any).count;
    const disabledUsers = (db.prepare("SELECT COUNT(*) as count FROM users WHERE status = 'disabled' AND role != 'admin'").get() as any).count;

    // Success rate
    const successRate = totalItems > 0 ? Math.round((foundItems / totalItems) * 100) : 0;

    // Area stats
    const areaStats = db.prepare(`
    SELECT location, COUNT(*) as count FROM items 
    WHERE location != '' 
    GROUP BY location 
    ORDER BY count DESC 
    LIMIT 5
  `).all() as any[];

    res.json({
        totalUsers,
        totalItems,
        pendingItems,
        publishedItems,
        foundItems,
        lostItems,
        foundTypeItems,
        todayItems,
        rejectedItems,
        disabledUsers,
        successRate,
        areaStats,
    });
});

// Chart data for dashboard
app.get('/api/stats/charts', (_req, res) => {
    // Daily trend (last 14 days)
    const dailyTrend = db.prepare(`
        SELECT date(created_at) as date,
               SUM(CASE WHEN type='lost' THEN 1 ELSE 0 END) as lost,
               SUM(CASE WHEN type='found' THEN 1 ELSE 0 END) as found
        FROM items
        WHERE created_at >= date('now', '-13 days', 'localtime')
        GROUP BY date(created_at)
        ORDER BY date ASC
    `).all() as any[];

    // Fill missing dates with 0
    const filledTrend: any[] = [];
    for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const existing = dailyTrend.find(r => r.date === dateStr);
        filledTrend.push({ date: dateStr.slice(5), lost: existing?.lost || 0, found: existing?.found || 0 });
    }

    // Category distribution
    const categoryStats = db.prepare(`
        SELECT category, COUNT(*) as count FROM items
        WHERE category != '' GROUP BY category ORDER BY count DESC
    `).all() as any[];

    // Area bar chart
    const areaStats = db.prepare(`
        SELECT location,
               SUM(CASE WHEN type='lost' THEN 1 ELSE 0 END) as lost,
               SUM(CASE WHEN type='found' THEN 1 ELSE 0 END) as found
        FROM items WHERE location != ''
        GROUP BY location ORDER BY (lost + found) DESC LIMIT 7
    `).all() as any[];

    // Status distribution
    const statusStats = db.prepare(`
        SELECT status, COUNT(*) as count FROM items GROUP BY status
    `).all() as any[];

    res.json({ dailyTrend: filledTrend, categoryStats, areaStats, statusStats });
});

// ==================== USER PROFILE ====================

// Check user status (for ban detection)
app.get('/api/users/:id/check-status', (req, res) => {
    const user = db.prepare('SELECT id, status FROM users WHERE id = ?').get(req.params.id) as any;
    if (!user) return res.status(404).json({ success: false, message: '用户不存在' });
    const settings: Record<string, string> = {};
    (db.prepare('SELECT key, value FROM settings').all() as any[]).forEach(r => { settings[r.key] = r.value; });
    res.json({
        status: user.status,
        disabled: user.status === 'disabled',
        contact_email: settings.contact_email || '',
        contact_phone: settings.contact_phone || '',
        site_name: settings.site_name || '校园失物招领平台',
    });
});

// Get user profile
app.get('/api/users/:id/profile', (req, res) => {
    const user = db.prepare('SELECT id, username, name, email, role, status, avatar_url, created_at FROM users WHERE id = ?').get(req.params.id) as any;
    if (!user) return res.status(404).json({ success: false, message: '用户不存在' });
    const itemCount = (db.prepare('SELECT COUNT(*) as count FROM items WHERE user_id = ?').get(user.id) as any).count;
    const favCount = (db.prepare('SELECT COUNT(*) as count FROM favorites WHERE user_id = ?').get(user.id) as any).count;
    res.json({ ...user, itemCount, favCount });
});

// Update user profile
app.put('/api/users/:id/profile', (req, res) => {
    const { name, email, avatar_url } = req.body;
    if (avatar_url !== undefined) {
        db.prepare('UPDATE users SET name = ?, email = ?, avatar_url = ? WHERE id = ?').run(name, email, avatar_url, req.params.id);
    } else {
        db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, req.params.id);
    }
    const user = db.prepare('SELECT id, username, name, email, role, avatar_url FROM users WHERE id = ?').get(req.params.id);
    res.json({ success: true, user });
});

// Change password
app.put('/api/users/:id/password', (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as any;
    if (!user) return res.status(404).json({ success: false, message: '用户不存在' });
    if (!bcrypt.compareSync(oldPassword, user.password)) return res.status(400).json({ success: false, message: '原密码错误' });
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.params.id);
    res.json({ success: true });
});

// ==================== FAVORITES ====================

// Get user favorites
app.get('/api/favorites', (req, res) => {
    const { user_id, page = '1', limit = '10' } = req.query;
    if (!user_id) return res.status(400).json({ success: false, message: '缺少 user_id' });
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;
    const total = (db.prepare('SELECT COUNT(*) as total FROM favorites WHERE user_id = ?').get(user_id) as any).total;
    const items = db.prepare(`
        SELECT items.*, users.name as publisher_name, favorites.id as fav_id, favorites.created_at as fav_time
        FROM favorites
        JOIN items ON favorites.item_id = items.id
        LEFT JOIN users ON items.user_id = users.id
        WHERE favorites.user_id = ?
        ORDER BY favorites.created_at DESC LIMIT ? OFFSET ?
    `).all(user_id, limitNum, offset);
    res.json({ items, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
});

// Add favorite
app.post('/api/favorites', (req, res) => {
    const { user_id, item_id } = req.body;
    if (!user_id || !item_id) return res.status(400).json({ success: false, message: '缺少参数' });
    try {
        const userExists = db.prepare('SELECT id FROM users WHERE id = ?').get(user_id);
        if (!userExists) return res.status(401).json({ success: false, message: '用户不存在，请重新登录' });
        const itemExists = db.prepare('SELECT id FROM items WHERE id = ?').get(item_id);
        if (!itemExists) return res.status(404).json({ success: false, message: '物品不存在' });
        db.prepare('INSERT INTO favorites (user_id, item_id) VALUES (?, ?)').run(user_id, item_id);
        res.json({ success: true });
    } catch (err: any) {
        if (err.message.includes('UNIQUE')) return res.json({ success: true, message: '已收藏' });
        res.status(500).json({ success: false, message: err.message });
    }
});

// Remove favorite
app.delete('/api/favorites', (req, res) => {
    const { user_id, item_id } = req.body;
    if (!user_id || !item_id) return res.status(400).json({ success: false, message: '缺少参数' });
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND item_id = ?').run(user_id, item_id);
    res.json({ success: true });
});

// Remove favorite (POST alternative - some browsers strip DELETE body)
app.post('/api/favorites/remove', (req, res) => {
    const { user_id, item_id } = req.body;
    if (!user_id || !item_id) return res.status(400).json({ success: false, message: '缺少参数' });
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND item_id = ?').run(user_id, item_id);
    res.json({ success: true });
});

// Check if favorited
app.get('/api/favorites/check', (req, res) => {
    const { user_id, item_id } = req.query;
    if (!user_id || !item_id) return res.json({ favorited: false });
    const fav = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND item_id = ?').get(user_id, item_id);
    res.json({ favorited: !!fav });
});

// ==================== NOTIFICATIONS ====================

// Get notifications
app.get('/api/notifications', (req, res) => {
    const { user_id, page = '1', limit = '20' } = req.query;
    if (!user_id) return res.status(400).json({ success: false, message: '缺少 user_id' });
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;
    const total = (db.prepare('SELECT COUNT(*) as total FROM notifications WHERE user_id = ?').get(user_id) as any).total;
    const unread = (db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(user_id) as any).count;
    const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(user_id, limitNum, offset);
    res.json({ notifications, total, unread, page: pageNum, totalPages: Math.ceil(total / limitNum) });
});

// Mark notification as read
app.put('/api/notifications/:id/read', (req, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

// Mark all as read
app.put('/api/notifications/read-all', (req, res) => {
    const { user_id } = req.body;
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user_id);
    res.json({ success: true });
});

// ==================== MESSAGES ====================

// Get conversations list
app.get('/api/messages/conversations', (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ success: false, message: '缺少 user_id' });
    const conversations = db.prepare(`
        SELECT
            CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END as other_id,
            MAX(messages.created_at) as last_time,
            (SELECT content FROM messages m2
             WHERE (m2.sender_id = messages.sender_id AND m2.receiver_id = messages.receiver_id)
                OR (m2.sender_id = messages.receiver_id AND m2.receiver_id = messages.sender_id)
             ORDER BY m2.created_at DESC LIMIT 1) as last_message,
            SUM(CASE WHEN receiver_id = ? AND is_read = 0 THEN 1 ELSE 0 END) as unread_count
        FROM messages
        WHERE sender_id = ? OR receiver_id = ?
        GROUP BY other_id
        ORDER BY last_time DESC
    `).all(user_id, user_id, user_id, user_id) as any[];

    const result = conversations.map((c: any) => {
        const otherUser = db.prepare('SELECT id, name, username, role FROM users WHERE id = ?').get(c.other_id) as any;
        return { ...c, otherUser };
    });
    res.json({ conversations: result });
});

// Get messages between two users
app.get('/api/messages', (req, res) => {
    const { user_id, other_id, page = '1', limit = '50' } = req.query;
    if (!user_id || !other_id) return res.status(400).json({ success: false });
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;
    const total = (db.prepare(
        'SELECT COUNT(*) as total FROM messages WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)'
    ).get(user_id, other_id, other_id, user_id) as any).total;
    const messages = db.prepare(`
        SELECT messages.*, u.name as sender_name FROM messages
        LEFT JOIN users u ON messages.sender_id = u.id
        WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
        ORDER BY messages.created_at DESC LIMIT ? OFFSET ?
    `).all(user_id, other_id, other_id, user_id, limitNum, offset);
    // Mark as read
    db.prepare('UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0').run(other_id, user_id);
    res.json({ messages: messages.reverse(), total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
});

// Send message
app.post('/api/messages', (req, res) => {
    const { sender_id, receiver_id, content } = req.body;
    if (!sender_id || !receiver_id || !content) return res.status(400).json({ success: false, message: '参数不完整' });
    if (sender_id) {
        const u = db.prepare('SELECT status FROM users WHERE id = ?').get(sender_id) as any;
        if (u?.status === 'disabled') return res.status(403).json({ success: false, message: '您的账号已被禁用，无法发送消息' });
    }
    const result = db.prepare('INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)').run(sender_id, receiver_id, content);
    res.json({ success: true, messageId: result.lastInsertRowid });
});

// ==================== SYSTEM SETTINGS ====================

// Get all settings
app.get('/api/settings', (_req, res) => {
    const rows = db.prepare('SELECT key, value FROM settings').all() as any[];
    const settings: Record<string, string> = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
});

// Save settings
app.put('/api/settings', (req, res) => {
    const entries = Object.entries(req.body) as [string, string][];
    const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    const saveAll = db.transaction(() => { entries.forEach(([k, v]) => upsert.run(k, v)); });
    saveAll();
    res.json({ success: true });
});

// ==================== ANNOUNCEMENTS ====================

// List announcements
app.get('/api/announcements', (req, res) => {
    const { status } = req.query;
    let sql = 'SELECT * FROM announcements';
    const params: any[] = [];
    if (status) { sql += ' WHERE status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
});

// Create announcement (+ push notifications if published)
app.post('/api/announcements', (req, res) => {
    const { title, content, status } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: '请输入公告标题' });
    const result = db.prepare('INSERT INTO announcements (title, content, status) VALUES (?, ?, ?)').run(title, content || '', status || 'draft');
    if (status === 'published') {
        const users = db.prepare("SELECT id FROM users WHERE role != 'admin' AND status = 'active'").all() as any[];
        const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)');
        const pushAll = db.transaction(() => {
            users.forEach(u => insertNotif.run(u.id, '新公告: ' + title, content || '', 'system'));
        });
        pushAll();
    }
    res.json({ success: true, id: result.lastInsertRowid });
});

// Update announcement (+ push notifications if status changed to published)
app.put('/api/announcements/:id', (req, res) => {
    const { title, content, status } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: '请输入公告标题' });
    const old = db.prepare('SELECT status FROM announcements WHERE id = ?').get(req.params.id) as any;
    db.prepare("UPDATE announcements SET title = ?, content = ?, status = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(title, content || '', status || 'draft', req.params.id);
    // Push notifications when changing from draft to published
    if (old && old.status !== 'published' && status === 'published') {
        const users = db.prepare("SELECT id FROM users WHERE role != 'admin' AND status = 'active'").all() as any[];
        const insertNotif = db.prepare('INSERT INTO notifications (user_id, title, content, type) VALUES (?, ?, ?, ?)');
        const pushAll = db.transaction(() => {
            users.forEach(u => insertNotif.run(u.id, '新公告: ' + title, content || '', 'system'));
        });
        pushAll();
    }
    res.json({ success: true });
});

// Delete announcement
app.delete('/api/announcements/:id', (req, res) => {
    db.prepare('DELETE FROM announcements WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

// Admin: get read stats for an announcement
app.get('/api/announcements/:id/reads', (req, res) => {
    const totalUsers = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role != 'admin' AND status = 'active'").get() as any).count;
    const reads = db.prepare(`
        SELECT ar.created_at as read_at, u.name, u.username
        FROM announcement_reads ar
        LEFT JOIN users u ON ar.user_id = u.id
        WHERE ar.announcement_id = ?
        ORDER BY ar.created_at DESC
    `).all(req.params.id) as any[];
    res.json({ totalUsers, readCount: reads.length, reads });
});

// User: get published announcements with read status
app.get('/api/user/announcements', (req, res) => {
    const { user_id } = req.query;
    const rows = db.prepare(`
        SELECT a.*,
            CASE WHEN ar.id IS NOT NULL THEN 1 ELSE 0 END as is_read
        FROM announcements a
        LEFT JOIN announcement_reads ar ON a.id = ar.announcement_id AND ar.user_id = ?
        WHERE a.status = 'published'
        ORDER BY a.created_at DESC
    `).all(user_id || 0) as any[];
    res.json(rows);
});

// User: acknowledge/read an announcement
app.post('/api/announcements/:id/read', (req, res) => {
    const { user_id } = req.body;
    if (!user_id) return res.status(400).json({ success: false, message: '缺少用户ID' });
    try {
        db.prepare('INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)').run(req.params.id, user_id);
        res.json({ success: true });
    } catch { res.json({ success: true }); }
});

// ==================== COMMENTS MANAGEMENT ====================

// List all comments (admin)
app.get('/api/admin/comments', (req, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;
    const total = (db.prepare('SELECT COUNT(*) as count FROM comments').get() as any).count;
    const rows = db.prepare(`
        SELECT comments.*, u.name as user_name, u.avatar_url, i.title as item_title
        FROM comments
        LEFT JOIN users u ON comments.user_id = u.id
        LEFT JOIN items i ON comments.item_id = i.id
        ORDER BY comments.created_at DESC LIMIT ? OFFSET ?
    `).all(limit, offset);
    res.json({ comments: rows, total, page, totalPages: Math.ceil(total / limit) });
});

// Delete comment (admin)
app.delete('/api/admin/comments/:id', (req, res) => {
    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
