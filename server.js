const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Catch all uncaught errors so the process never silently exits
process.on('uncaughtException', function(err) {
    console.error('UNCAUGHT EXCEPTION:', err.message);
});

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite database
const db = new sqlite3.Database('./library.db', function(err) {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database (library.db).');

        db.serialize(function() {
            db.run(
                'CREATE TABLE IF NOT EXISTS users (' +
                '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
                '  username TEXT UNIQUE,' +
                '  password TEXT' +
                ')'
            );

            db.run(
                'CREATE TABLE IF NOT EXISTS books (' +
                '  book_id TEXT PRIMARY KEY,' +
                '  name TEXT,' +
                '  author TEXT,' +
                '  publisher TEXT,' +
                '  quantity INTEGER' +
                ')'
            );

            db.run(
                'CREATE TABLE IF NOT EXISTS students (' +
                '  student_id TEXT PRIMARY KEY,' +
                '  student_name TEXT' +
                ')'
            );

            db.run(
                'CREATE TABLE IF NOT EXISTS issue_book (' +
                '  book_id TEXT,' +
                '  student_id TEXT,' +
                '  student_name TEXT,' +
                '  issue_date TEXT,' +
                '  PRIMARY KEY (book_id, student_id)' +
                ')'
            );

            // Insert default admin
            db.run(
                'INSERT OR IGNORE INTO users (username, password) VALUES (?, ?)',
                ['admin', 'admin123']
            );
        });
    }
});

// ── 1. LOGIN ──────────────────────────────────────────────────────────────────
app.post('/api/login', function(req, res) {
    var username = req.body.username;
    var password = req.body.password;

    db.get(
        'SELECT * FROM users WHERE username = ? AND password = ?',
        [username, password],
        function(err, row) {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            if (row) {
                res.json({ success: true, message: 'Login Success' });
            } else {
                res.status(401).json({ success: false, message: 'Invalid Login' });
            }
        }
    );
});

// ── 2. ADD BOOK ───────────────────────────────────────────────────────────────
app.post('/api/books', function(req, res) {
    var book_id   = req.body.book_id;
    var name      = req.body.name;
    var author    = req.body.author;
    var publisher = req.body.publisher;
    var quantity  = req.body.quantity;

    db.run(
        'INSERT INTO books (book_id, name, author, publisher, quantity) VALUES (?, ?, ?, ?, ?)',
        [book_id, name, author, publisher, quantity],
        function(err) {
            if (err) {
                return res.status(500).json({ success: false, message: 'Error adding book: ' + err.message });
            }
            res.json({ success: true, message: 'Book Added Successfully' });
        }
    );
});

// ── 3. VIEW BOOKS ─────────────────────────────────────────────────────────────
app.get('/api/books', function(req, res) {
    db.all('SELECT * FROM books', [], function(err, rows) {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error fetching books' });
        }
        res.json({ success: true, books: rows });
    });
});



// ── 5. ISSUE BOOK ─────────────────────────────────────────────────────────────
app.post('/api/issue', function(req, res) {
    var book_id      = req.body.book_id;
    var student_id   = req.body.student_id;
    var student_name = req.body.student_name;
    var issue_date   = req.body.issue_date;

    // Step 1: Check quantity
    db.get(
        'SELECT quantity FROM books WHERE book_id = ?',
        [book_id],
        function(err, row) {
            if (err) return res.status(500).json({ success: false, message: 'Database Error' });
            if (!row) return res.status(404).json({ success: false, message: 'Book Not Found' });

            if (row.quantity > 0) {
                // Step 2: Reduce quantity
                db.run(
                    'UPDATE books SET quantity = quantity - 1 WHERE book_id = ?',
                    [book_id],
                    function(updateErr) {
                        if (updateErr) return res.status(500).json({ success: false, message: 'Error updating quantity' });

                        // Step 3: Save issue record
                        db.run(
                            'INSERT INTO issue_book (book_id, student_id, student_name, issue_date) VALUES (?, ?, ?, ?)',
                            [book_id, student_id, student_name, issue_date],
                            function(insertErr) {
                                if (insertErr) {
                                    db.run('UPDATE books SET quantity = quantity + 1 WHERE book_id = ?', [book_id]);
                                    return res.status(500).json({ success: false, message: 'Error issuing book. Already issued?' });
                                }
                                res.json({ success: true, message: 'Book Issued Successfully' });
                            }
                        );
                    }
                );
            } else {
                res.status(400).json({ success: false, message: 'Book Not Available (Quantity = 0)' });
            }
        }
    );
});

// ── 6. RETURN BOOK ────────────────────────────────────────────────────────────
app.post('/api/return', function(req, res) {
    var book_id    = req.body.book_id;
    var student_id = req.body.student_id;

    db.get(
        'SELECT * FROM issue_book WHERE book_id = ? AND student_id = ?',
        [book_id, student_id],
        function(err, row) {
            if (err) return res.status(500).json({ success: false, message: 'Database Error' });
            if (!row) return res.status(404).json({ success: false, message: 'No such issue record found' });

            // Step 1: Delete issue record
            db.run(
                'DELETE FROM issue_book WHERE book_id = ? AND student_id = ?',
                [book_id, student_id],
                function(delErr) {
                    if (delErr) return res.status(500).json({ success: false, message: 'Error removing issue record' });

                    // Step 2: Restore quantity
                    db.run(
                        'UPDATE books SET quantity = quantity + 1 WHERE book_id = ?',
                        [book_id],
                        function(updateErr) {
                            if (updateErr) return res.status(500).json({ success: false, message: 'Error restoring quantity' });
                            res.json({ success: true, message: 'Book Returned Successfully' });
                        }
                    );
                }
            );
        }
    );
});

// ── 7. VIEW ISSUED BOOKS ──────────────────────────────────────────────────────
app.get('/api/issued', function(req, res) {
    db.all('SELECT * FROM issue_book', [], function(err, rows) {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error fetching issued history' });
        }
        res.json({ success: true, issued: rows });
    });
});

// ── START SERVER ──────────────────────────────────────────────────────────────
app.listen(PORT, function() {
    console.log('Server is running on http://localhost:' + PORT);
});
