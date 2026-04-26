<?php
require_once 'db_connect.php';
header('Content-Type: text/plain');

$full_name    = trim($_POST['full_name']          ?? '');
$email        = trim($_POST['email']              ?? '');
$password     = trim($_POST['password']           ?? '');
$confirm_pass = trim($_POST['confirm_password']   ?? '');

// FIX: Force student lang — hindi pwedeng mag-register bilang admin
// Kahit mag-inspect ng browser at magpadala ng user-type=admin, hindi papayagan
$user_type = 'student';

// Validation
if (empty($full_name) || empty($email) || empty($password) || empty($confirm_pass)) {
    echo "error: Please fill in all fields."; exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo "error: Invalid email address."; exit;
}
if (strlen($password) < 6) {
    echo "error: Password must be at least 6 characters."; exit;
}
if ($password !== $confirm_pass) {
    echo "error: Passwords do not match."; exit;
}

// Check registration limit (students only)
// Create settings table if not exists
$conn->query("CREATE TABLE IF NOT EXISTS settings (
    setting_key   VARCHAR(50) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL
)");

$limitResult = $conn->query("SELECT setting_value FROM settings WHERE setting_key = 'registration_limit'");

if ($limitResult && $limitResult->num_rows > 0) {
    $limit = (int)$limitResult->fetch_assoc()['setting_value'];

    $countResult = $conn->query("SELECT COUNT(*) as total FROM students WHERE user_type = 'student'");
    $count       = (int)$countResult->fetch_assoc()['total'];

    if ($count >= $limit) {
        echo "error: Registration is full ({$count}/{$limit}). Please contact your administrator.";
        $conn->close();
        exit;
    }
}

// Check if email already exists
$check = $conn->prepare("SELECT id FROM students WHERE student_number = ? LIMIT 1");
$check->bind_param("s", $email);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    echo "error: That email is already registered.";
    $check->close(); $conn->close(); exit;
}
$check->close();

// Hash password & insert
$hashed = password_hash($password, PASSWORD_BCRYPT);
$stmt   = $conn->prepare("INSERT INTO students (student_number, full_name, email, password_hash, user_type) VALUES (?, ?, ?, ?, ?)");
$stmt->bind_param("sssss", $email, $full_name, $email, $hashed, $user_type);

if ($stmt->execute()) {
    echo "success";
} else {
    echo "error: Registration failed. " . $stmt->error;
}

$stmt->close();
$conn->close();
?>