KAPAG WANT KO MAG PALIT NG PASSWORD NG ADMIN

Gawalang ako ng  PHP file sa  XAMPP htdocs folder — halimbawa hash.php:


<?php
echo password_hash('222222', PASSWORD_BCRYPT);
?>
```

Tapos buksan sa browser: `http://localhost/hash.php`

Makakakita ka ng output na ganito: $2y$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```


UPDATE students 
SET password_hash = '$2y$10$PaaaHQa5DBSXENhb234i8ONJe53YYFbErEPj.maBd4g5ETDaHS.5G'
WHERE email = 'admin@gmail.com';


Kasi nong nag log isi user hindi nag sa save sa database, tapos walang laman yung sa choose instructor eh meron naman sa sql na na save ko. yang naka attached.


http://localhost/Software_Engineering_System


Step-by-Step Guide: Upload sa InfinityFree

STEP 1: I-export ang Database

Sa phpMyAdmin, naka-click ka na sa bccstudents
Click Export sa taas
Format: SQL (default na)
Click Go
Mase-save ang bccstudents.sql sa Downloads mo


STEP 2: Mag-sign up sa InfinityFree

Pumunta sa infinityfree.com
Click Sign Up → gumawa ng account
Pagka-login, click New Account
Pumili ng free subdomain (ex: bccfeedback.infinityfreeapp.com)
Click Create Account → hintayin matapos


STEP 3: I-setup ang Database sa InfinityFree

Sa InfinityFree control panel, hanapin ang MySQL Databases
Gumawa ng bagong database:

Database name: kahit ano (ex: bccstudents)
I-catat ang: hostname, database name, username, password


Click Create Database
Hanapin ang phpMyAdmin sa control panel → buksan
Sa phpMyAdmin ng InfinityFree:

Piliin ang database mo sa left
Click Import
Click Choose File → piliin ang bccstudents.sql mo
Click Go


Hintayin matapos — dapat makita mo na ang 8 tables mo


STEP 4: I-update ang db_connect.php
Buksan ang db_connect.php mo, palitan ng credentials mula sa InfinityFree:
php<?php
$host = "sqlXXX.infinityfree.com";  // hostname mula sa InfinityFree
$db   = "epXXXXXX_bccstudents";     // database name mula sa InfinityFree
$user = "epXXXXXX_username";        // username mula sa InfinityFree
$pass = "your_password";            // password mo
$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
?>

STEP 5: I-update ang script.js
Hanapin itong line sa script.js:
jsfetch('http://localhost/Software_Engineering_System/Evaluation_Form.php',
Palitan ng:
jsfetch('Evaluation_Form.php',

STEP 6: I-upload ang Files sa InfinityFree
Option A — File Manager (mas madali):

Sa control panel → File Manager
Buksan ang htdocs folder
I-upload lahat ng files mo:

index.html
style.css
script.js
Lahat ng .php files
Image folder (kasama ang bcclogo.png, etc.)

$host = "localhost";
$user = "root";
$pass = ""; 
$db = "bccstudents"; 




TRUNCATE TABLE password_reset_requests; 
madedelete yung laman nong table tapos Reset din ang ID (auto-increment) babalik sa 1


-- ============================================
-- BCC Feedback System — Signatories Table
-- Run this once in your InfinityFree phpMyAdmin
-- ============================================

CREATE TABLE IF NOT EXISTS `signatories` (
    `id`         INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `role`       VARCHAR(50)  NOT NULL UNIQUE,   -- prepared_by, checked_by, noted_by, approved_by
    `label`      VARCHAR(100) NOT NULL,           -- Display label e.g. "Prepared by"
    `name`       VARCHAR(150) NOT NULL DEFAULT '',
    `position`   VARCHAR(150) NOT NULL DEFAULT '',
    `department` VARCHAR(150) NOT NULL DEFAULT ''
);

-- Default rows (edit names/positions via Admin Panel later)
INSERT INTO `signatories` (`role`, `label`, `name`, `position`, `department`) VALUES
('prepared_by', 'Prepared by',  '', '', ''),
('checked_by',  'Checked by',   '', '', ''),
('noted_by',    'Noted by',     '', '', ''),
('approved_by', 'Approved by',  '', '', '');



Signatories html snippet 
<!-- ================================================
     PASTE THIS INSIDE YOUR ADMIN PANEL SECTION
     e.g. as a new tab/card called "Signatories"
     ================================================ -->

<div id="section-signatories" style="display:none;">
  <div style="background:#fff;border-radius:10px;padding:24px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
    <h2 style="margin-top:0;font-size:18px;color:#1a237e;">
      <i class="fas fa-signature"></i> Manage Signatories
    </h2>
    <p style="color:#555;font-size:13px;margin-top:4px;">
      Set the names, positions, and departments of the people who sign the Feedback Evaluation Report.
    </p>

    <div id="signatories-list" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px;">
      <!-- Cards injected by JS -->
      <div style="text-align:center;padding:40px;color:#aaa;grid-column:span 2;">Loading signatories...</div>
    </div>

    <div style="text-align:right;margin-top:20px;">
      <button onclick="saveAllSignatories()"
        style="background:#1565c0;color:#fff;border:none;padding:10px 28px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">
        <i class="fas fa-save"></i> Save All Changes
      </button>
    </div>
  </div>
</div>


<!-- ================================================
     SIGNATORY EDIT MODAL (optional — for mobile)
     Not strictly needed since cards are inline-editable
     ================================================ -->




     Signatories script
     // ============================================================
// SIGNATORIES MAINTENANCE — paste these into your script.js
// ============================================================

// Store loaded signatories in memory
let signatoriesData = [];

// Load and render signatory cards
function loadSignatories() {
    fetch('manage_signatories.php?action=get')
        .then(r => r.json())
        .then(res => {
            if (!res.success) return;
            signatoriesData = res.data;
            const container = document.getElementById('signatories-list');
            if (!container) return;

            const labelColors = {
                prepared_by:  '#1565c0',
                checked_by:   '#2e7d32',
                noted_by:     '#e65100',
                approved_by:  '#6a1b9a'
            };

            container.innerHTML = signatoriesData.map(s => `
                <div style="border:1px solid #e0e0e0;border-radius:10px;padding:20px;background:#fafafa;">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
                        <span style="background:${labelColors[s.role] || '#333'};color:#fff;
                            padding:4px 12px;border-radius:20px;font-size:12px;font-weight:700;">
                            ${s.label}
                        </span>
                    </div>

                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px;color:#555;font-weight:600;display:block;margin-bottom:4px;">
                            Full Name
                        </label>
                        <input type="text" id="sig-name-${s.role}"
                            value="${escapeAttr(s.name)}"
                            placeholder="e.g. Juan Dela Cruz"
                            style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;
                                font-size:13px;box-sizing:border-box;">
                    </div>

                    <div style="margin-bottom:10px;">
                        <label style="font-size:12px;color:#555;font-weight:600;display:block;margin-bottom:4px;">
                            Position / Designation
                        </label>
                        <input type="text" id="sig-position-${s.role}"
                            value="${escapeAttr(s.position)}"
                            placeholder="e.g. Cashier / Admin Officer"
                            style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;
                                font-size:13px;box-sizing:border-box;">
                    </div>

                    <div>
                        <label style="font-size:12px;color:#555;font-weight:600;display:block;margin-bottom:4px;">
                            Department / Office
                        </label>
                        <input type="text" id="sig-dept-${s.role}"
                            value="${escapeAttr(s.department)}"
                            placeholder="e.g. Finance Office"
                            style="width:100%;padding:8px 10px;border:1px solid #ccc;border-radius:6px;
                                font-size:13px;box-sizing:border-box;">
                    </div>
                </div>
            `).join('');
        })
        .catch(err => {
            console.error('Error loading signatories:', err);
            document.getElementById('signatories-list').innerHTML =
                '<p style="color:red;grid-column:span 2;">Could not load signatories.</p>';
        });
}

// Save all signatory cards at once
function saveAllSignatories() {
    if (!signatoriesData.length) return;

    const saveBtn = document.querySelector('[onclick="saveAllSignatories()"]');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }

    const promises = signatoriesData.map(s => {
        const name       = document.getElementById(`sig-name-${s.role}`)?.value.trim()     || '';
        const position   = document.getElementById(`sig-position-${s.role}`)?.value.trim() || '';
        const department = document.getElementById(`sig-dept-${s.role}`)?.value.trim()     || '';

        return fetch('manage_signatories.php?action=update', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ role, name, position, department, role: s.role })
        }).then(r => r.json());
    });

    Promise.all(promises)
        .then(results => {
            const allOk = results.every(r => r.success);
            alert(allOk ? '✅ Signatories saved successfully!' : '⚠️ Some signatories could not be saved. Please try again.');
            if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Save All Changes'; }
            loadSignatories(); // refresh
        })
        .catch(err => {
            console.error('Save error:', err);
            alert('Error saving signatories.');
            if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Save All Changes'; }
        });
}

// Helper: escape for HTML attribute values
function escapeAttr(str) {
    return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ============================================================
// CALL loadSignatories() when admin navigates to that section
// Example (adjust to match your nav logic):
//
//   function showSection(section) {
//       ...
//       if (section === 'signatories') loadSignatories();
//   }
// ============================================================

