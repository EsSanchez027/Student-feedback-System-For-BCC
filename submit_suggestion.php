<?php
require_once 'db_connect.php';
header('Content-Type: text/plain');

session_start();
$username   = $_SESSION['full_name'] ?? 'Anonymous';
$subject    = trim($_POST['subject']    ?? '');
$category   = trim($_POST['category']  ?? '');
$suggestion = trim($_POST['suggestion'] ?? '');

if (empty($category) || empty($suggestion)) {
    echo "error: Please fill in all required fields."; exit;
}

$dupCheck = $conn->prepare("SELECT id FROM suggestions WHERE username = ? AND category = ? LIMIT 1");
$dupCheck->bind_param("ss", $username, $category);
$dupCheck->execute();
$dupCheck->store_result();
if ($dupCheck->num_rows > 0) {
    echo "error: You have already submitted a suggestion for this category.";
    $dupCheck->close();
    exit;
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

$stmt = $conn->prepare("INSERT INTO suggestions (subject, category, suggestion, username, semester, school_year) VALUES (?, ?, ?, ?, ?, ?)");
$stmt->bind_param("ssssss", $subject, $category, $suggestion, $username, $currentSemester, $currentSchoolYear);

echo $stmt->execute() ? "success" : "error: " . $stmt->error;
$stmt->close(); $conn->close();
?>