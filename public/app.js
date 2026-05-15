// Navigation Logic
function navTo(screenId) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
        screens[i].classList.remove('active');
    }
    document.getElementById(screenId).classList.add('active');
    window.scrollTo(0, 0);
}

// Notification System
function showNotification(message, type) {
    if (!type) type = 'success';
    var container = document.getElementById('notifContainer');
    var notif = document.createElement('div');
    notif.className = 'notification ' + type;
    
    var icon = (type === 'success') ? 'fa-circle-check' : 'fa-circle-exclamation';
    notif.innerHTML = '<i class="fa-solid ' + icon + '"></i> <span>' + message + '</span>';
    
    container.appendChild(notif);
    
    setTimeout(function() {
        notif.style.animation = 'fadeOut 0.3s forwards';
        setTimeout(function() {
            notif.remove();
        }, 300);
    }, 3000);
}

// 1. LOGIN
var loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        var u = document.getElementById('username').value;
        var p = document.getElementById('password').value;
        
        try {
            var res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: u, password: p })
            });
            var data = await res.json();
            
            if (data.success) {
                showNotification(data.message, 'success');
                document.getElementById('loginForm').reset();
                navTo('dashboardScreen');
            } else {
                showNotification(data.message, 'error');
            }
        } catch (err) {
            showNotification('Server connection failed', 'error');
        }
    });
}

// LOGOUT
var logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', function() {
        navTo('loginScreen');
        showNotification('Logged out successfully', 'success');
    });
}

// 2. ADD BOOK
var addBookForm = document.getElementById('addBookForm');
if (addBookForm) {
    addBookForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        var payload = {
            book_id: document.getElementById('add_bookId').value,
            name: document.getElementById('add_name').value,
            author: document.getElementById('add_author').value,
            publisher: document.getElementById('add_publisher').value,
            quantity: parseInt(document.getElementById('add_quantity').value, 10)
        };
        
        try {
            var res = await fetch('/api/books', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            var data = await res.json();
            if (data.success) {
                showNotification(data.message, 'success');
                document.getElementById('addBookForm').reset();
            } else {
                showNotification(data.message, 'error');
            }
        } catch (err) {
            showNotification('Error adding book', 'error');
        }
    });
}

// 3. VIEW BOOKS
async function loadAllBooks() {
    var tbody = document.getElementById('viewBooksBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Synchronizing database...</td></tr>';
    try {
        var res = await fetch('/api/books');
        var data = await res.json();
        if (data.success) {
            if (data.books.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: #888">No books found in inventory</td></tr>';
                return;
            }
            var html = '';
            for (var i = 0; i < data.books.length; i++) {
                var b = data.books[i];
                var qtyColor = (b.quantity > 0) ? '#00f2ad' : '#ff3366';
                html += '<tr>';
                html += '<td>' + b.book_id + '</td>';
                html += '<td><strong>' + b.name + '</strong></td>';
                html += '<td>' + b.author + '</td>';
                html += '<td>' + b.publisher + '</td>';
                html += '<td><span style="color: ' + qtyColor + '">' + b.quantity + '</span></td>';
                html += '</tr>';
            }
            tbody.innerHTML = html;
        }
    } catch (err) {
        showNotification('Sync error', 'error');
    }
}

// 4. VIEW ISSUED HISTORY
async function loadIssuedHistory() {
    var tbody = document.getElementById('viewIssuedBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Retreiving history...</td></tr>';
    try {
        var res = await fetch('/api/issued');
        var data = await res.json();
        if (data.success) {
            if (data.issued.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: #888">No issued records found</td></tr>';
                return;
            }
            var html = '';
            for (var i = 0; i < data.issued.length; i++) {
                var item = data.issued[i];
                html += '<tr>';
                html += '<td>' + item.book_id + '</td>';
                html += '<td>' + item.student_id + '</td>';
                html += '<td>' + item.student_name + '</td>';
                html += '<td>' + item.issue_date + '</td>';
                html += '</tr>';
            }
            tbody.innerHTML = html;
        }
    } catch (err) {
        showNotification('Query failed', 'error');
    }
}

// 5. ISSUE BOOK
var issueBookForm = document.getElementById('issueBookForm');
if (issueBookForm) {
    issueBookForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        var payload = {
            book_id: document.getElementById('issue_bookId').value,
            student_id: document.getElementById('issue_studentId').value,
            student_name: document.getElementById('issue_studentName').value,
            issue_date: document.getElementById('issue_date').value
        };
        try {
            var res = await fetch('/api/issue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            var data = await res.json();
            if (data.success) {
                showNotification(data.message, 'success');
                document.getElementById('issueBookForm').reset();
            } else {
                showNotification(data.message, 'error');
            }
        } catch (err) {
            showNotification('Transaction failed', 'error');
        }
    });
}

// 6. RETURN BOOK
var returnBookForm = document.getElementById('returnBookForm');
if (returnBookForm) {
    returnBookForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        var payload = {
            book_id: document.getElementById('return_bookId').value,
            student_id: document.getElementById('return_studentId').value
        };
        try {
            var res = await fetch('/api/return', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            var data = await res.json();
            if (data.success) {
                showNotification(data.message, 'success');
                document.getElementById('returnBookForm').reset();
            } else {
                showNotification(data.message, 'error');
            }
        } catch (err) {
            showNotification('Recovery failed', 'error');
        }
    });
}
