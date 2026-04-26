<?php
session_start();


require_once 'db_connect.php';


header('Content-Type: text/plain');


$student_number  = trim($_POST['username']   ?? '');
$password        = trim($_POST['password']   ?? '');
$user_type_input = strtolower(trim($_POST['user-type'] ?? ''));


if (empty($student_number) || empty($password) || empty($user_type_input)) {
    echo "error: Please fill in all fields.";
    exit;
}


$sql  = "SELECT * FROM students WHERE student_number = ? LIMIT 1";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo "error: Query preparation failed.";
    exit;
}

$stmt->bind_param("s", $student_number);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo "error: User not found.";
    $stmt->close();
    $conn->close();
    exit;
}

$row = $result->fetch_assoc();


if (!password_verify($password, $row['password_hash'])) {
    echo "error: Invalid password.";
    $stmt->close();
    $conn->close();
    exit;
}

if (isset($row['is_active']) && $row['is_active'] == 0) {
    echo "error: Your account has been deactivated. Please contact the administrator.";
    $stmt->close();
    $conn->close();
    exit;
}


if ($row['user_type'] !== $user_type_input) {
    echo "error: User type does not match.";
    $stmt->close();
    $conn->close();
    exit;
}



$_SESSION['student_number'] = $row['student_number'];
$_SESSION['full_name']      = $row['full_name'];
$_SESSION['user_type']      = $row['user_type'];


echo "success|" . $row['user_type'] . "|" . $row['student_number'] . "|" . $row['full_name'];

$stmt->close();
$conn->close();
?>