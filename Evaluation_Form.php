<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: text/plain');

if (!isset($_SESSION['student_number'])) {
    echo "error: Not logged in."; exit;
}

// ✅ Ng ganito
$username = htmlspecialchars(strip_tags(trim($_SESSION['full_name'] ?? ($_POST['username'] ?? 'Guest'))), ENT_QUOTES, 'UTF-8');
$subject  = htmlspecialchars(strip_tags(trim($_POST['subject']  ?? '')), ENT_QUOTES, 'UTF-8');
$comment  = htmlspecialchars(strip_tags(trim($_POST['comment']  ?? '')), ENT_QUOTES, 'UTF-8');

if (empty($subject)) {
    echo "error: No subject selected."; exit;
}

if (is_numeric($subject)) {
    $empStmt = $conn->prepare("SELECT full_name, credentials FROM employees WHERE id = ? AND is_active = 1");
    if ($empStmt) {
        $empStmt->bind_param("i", $subject);
        $empStmt->execute();
        $empResult = $empStmt->get_result()->fetch_assoc();
        $empStmt->close();
        if ($empResult) {
           // ✅ Ng ganito
$subject = htmlspecialchars(strip_tags(trim($empResult['full_name'])), ENT_QUOTES, 'UTF-8');
if (!empty($empResult['credentials'])) {
    $subject .= ' (' . htmlspecialchars(strip_tags(trim($empResult['credentials'])), ENT_QUOTES, 'UTF-8') . ')';
}
        } else {
            echo "error: Selected instructor not found."; exit;
        }
    }
}

// Duplicate check
$dupCheck = $conn->prepare("SELECT id FROM evaluation_feedbacks WHERE username = ? AND subject = ? LIMIT 1");
$dupCheck->bind_param("ss", $username, $subject);
$dupCheck->execute();
$dupCheck->store_result();
if ($dupCheck->num_rows > 0) {
    echo "error: You have already submitted a feedback for this instructor.";
    $dupCheck->close(); exit;
}
$dupCheck->close();

// Get current semester
$semResult  = $conn->query("SELECT setting_value FROM settings WHERE setting_key = 'current_semester' LIMIT 1");
$semRow     = $semResult->fetch_assoc();
$semester   = $semRow['setting_value'] ?? '1st Semester';

$syResult   = $conn->query("SELECT setting_value FROM settings WHERE setting_key = 'current_school_year' LIMIT 1");
$syRow      = $syResult->fetch_assoc();
$schoolYear = $syRow['setting_value'] ?? '2025-2026';

// Get criteria dynamically
$criteriaResult = $conn->query("SELECT id FROM evaluation_criteria WHERE is_active = 1 ORDER BY sort_order ASC");
$criteria = [];
while ($row = $criteriaResult->fetch_assoc()) {
    $criteria[] = 'c' . $row['id'];
}

if (empty($criteria)) {
    echo "error: No criteria found."; exit;
}

// Validate criteria
foreach ($criteria as $crit) {
    if (!isset($_POST[$crit]) || $_POST[$crit] === '') {
        echo "error: Please rate all criteria."; exit;
    }
    $val = intval($_POST[$crit]);
    if ($val < 1 || $val > 5) {
        echo "error: Invalid rating value for $crit."; exit;
    }
}

// Insert
$stmt = $conn->prepare(
    "INSERT INTO evaluation_feedbacks (username, subject, criterion, rating, comment, semester, school_year, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())"
);

if (!$stmt) {
    echo "error: Query preparation failed: " . $conn->error; exit;
}

foreach ($criteria as $crit) {
    $rating = intval($_POST[$crit]);
    $stmt->bind_param("sssssss", $username, $subject, $crit, $rating, $comment, $semester, $schoolYear);
    if (!$stmt->execute()) {
        echo "error: Failed to save rating for $crit: " . $stmt->error;
        $stmt->close(); $conn->close(); exit;
    }
}

$stmt->close();
$conn->close();
echo "success";
?>