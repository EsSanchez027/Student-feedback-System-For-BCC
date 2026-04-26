<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: text/plain');

function sanitize($data) {
    return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
}

$username = sanitize(trim($_POST['username'] ?? ''));
$subject  = sanitize(trim($_POST['subject']  ?? ''));

if (empty($username) || empty($subject)) {
    echo "error: Missing fields."; exit;
}

// Duplicate check
$dupCheck = $conn->prepare("SELECT id FROM poll_responses WHERE username = ? AND subject = ? LIMIT 1");
$dupCheck->bind_param("ss", $username, $subject);
$dupCheck->execute();
$dupCheck->store_result();
if ($dupCheck->num_rows > 0) {
    echo "error: You have already submitted a poll for this instructor.";
    $dupCheck->close(); exit;
}
$dupCheck->close();

// Get current semester from settings
$semResult = $conn->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('current_semester', 'current_school_year')");
$semSettings = [];
while ($row = $semResult->fetch_assoc()) {
    $semSettings[$row['setting_key']] = $row['setting_value'];
}
$currentSemester   = $semSettings['current_semester']   ?? '1st Semester';
$currentSchoolYear = $semSettings['current_school_year'] ?? '2025-2026';

// Get active poll questions dynamically
$qResult = $conn->query("SELECT id FROM poll_questions WHERE is_active = 1 ORDER BY sort_order ASC");
$questions = [];
while ($row = $qResult->fetch_assoc()) $questions[] = $row;

if (empty($questions)) {
    echo "error: No poll questions found."; exit;
}

// Validate — all questions must be answered
foreach ($questions as $q) {
    $key = 'pq' . $q['id'];
    if (empty(trim($_POST[$key] ?? ''))) {
        echo "error: Please answer all poll questions."; exit;
    }
}

// Build answers — map to p1,p2,p3,p4,p5 for DB compatibility
$p1 = sanitize(trim($_POST['pq' . ($questions[0]['id'] ?? 0)] ?? ''));
$p2 = sanitize(trim($_POST['pq' . ($questions[1]['id'] ?? 0)] ?? ''));
$p3 = sanitize(trim($_POST['pq' . ($questions[2]['id'] ?? 0)] ?? ''));
$p4 = sanitize(trim($_POST['pq' . ($questions[3]['id'] ?? 0)] ?? ''));
$p5 = sanitize(trim($_POST['pq' . ($questions[4]['id'] ?? 0)] ?? ''));

$stmt = $conn->prepare("INSERT INTO poll_responses (username, subject, p1, p2, p3, p4, p5, semester, school_year, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())");
$stmt->bind_param("sssssssss", $username, $subject, $p1, $p2, $p3, $p4, $p5, $currentSemester, $currentSchoolYear);

if ($stmt->execute()) {
    echo "success";
} else {
    echo "error: " . $stmt->error;
}

$stmt->close();
$conn->close();
?>