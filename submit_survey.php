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
$dupCheck = $conn->prepare("SELECT id FROM survey_responses WHERE username = ? AND subject = ? LIMIT 1");
$dupCheck->bind_param("ss", $username, $subject);
$dupCheck->execute();
$dupCheck->store_result();
if ($dupCheck->num_rows > 0) {
    echo "error: You have already submitted a survey for this instructor.";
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

// Get active survey questions dynamically
$qResult = $conn->query("SELECT id, is_required FROM survey_questions WHERE is_active = 1 ORDER BY sort_order ASC");
$questions = [];
while ($row = $qResult->fetch_assoc()) $questions[] = $row;

if (empty($questions)) {
    echo "error: No survey questions found."; exit;
}

// Validate required questions
foreach ($questions as $q) {
    $key = 'sq' . $q['id'];
    if ($q['is_required'] == 1 && empty(trim($_POST[$key] ?? ''))) {
        echo "error: Please fill in all required fields."; exit;
    }
}

// Build answers
$answers = [];
foreach ($questions as $q) {
    $key = 'sq' . $q['id'];
    $answers['sq' . $q['id']] = sanitize(trim($_POST[$key] ?? ''));
}

$q1 = $answers['sq' . ($questions[0]['id'] ?? 0)] ?? '';
$q2 = $answers['sq' . ($questions[1]['id'] ?? 0)] ?? '';
$q3 = $answers['sq' . ($questions[2]['id'] ?? 0)] ?? '';
$q4 = $answers['sq' . ($questions[3]['id'] ?? 0)] ?? '';

$stmt = $conn->prepare("INSERT INTO survey_responses (username, subject, q1, q2, q3, q4, semester, school_year, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())");
$stmt->bind_param("ssssssss", $username, $subject, $q1, $q2, $q3, $q4, $currentSemester, $currentSchoolYear);

if ($stmt->execute()) {
    echo "success";
} else {
    echo "error: " . $stmt->error;
}

$stmt->close();
$conn->close();
?>