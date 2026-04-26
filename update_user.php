<?php
require_once 'db_connect.php';
header('Content-Type: application/json');

$data   = json_decode(file_get_contents('php://input'), true);
$action = $data['action'] ?? '';

if ($action === 'edit') {
    $sn       = $conn->real_escape_string($data['student_number']);
    $name     = $conn->real_escape_string($data['full_name']);
    $email    = $conn->real_escape_string($data['email']);
    $userType = $conn->real_escape_string($data['user_type']);

    $sql = "UPDATE students SET full_name='$name', email='$email', user_type='$userType' WHERE student_number='$sn'";
    if ($conn->query($sql)) {
        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'message' => $conn->error]);
    }

} elseif ($action === 'toggle_status') {
    $sn       = $conn->real_escape_string($data['student_number']);
    $isActive = (int)$data['is_active'];

    $sql = "UPDATE students SET is_active=$isActive WHERE student_number='$sn'";
    if ($conn->query($sql)) {
        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'message' => $conn->error]);
    }

} else {
    echo json_encode(['success' => false, 'message' => 'Invalid action.']);
}

$conn->close();
?>