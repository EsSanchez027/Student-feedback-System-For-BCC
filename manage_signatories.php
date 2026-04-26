<?php
require_once 'db_connect.php';
header('Content-Type: application/json');
error_reporting(0);
ini_set('display_errors', 0);

$action = $_GET['action'] ?? $_POST['action'] ?? '';

// GET all signatories
if ($action === 'get') {
    $result = $conn->query("SELECT * FROM signatories ORDER BY id ASC");
    $rows = [];
    while ($row = $result->fetch_assoc()) $rows[] = $row;
    echo json_encode(['success' => true, 'data' => $rows]);
    exit;
}

// UPDATE a signatory by role
if ($action === 'update') {
    $input      = json_decode(file_get_contents('php://input'), true);
    $role       = $conn->real_escape_string(trim($input['role']       ?? ''));
    $name       = $conn->real_escape_string(trim($input['name']       ?? ''));
    $position   = $conn->real_escape_string(trim($input['position']   ?? ''));
    $department = $conn->real_escape_string(trim($input['department'] ?? ''));

    if (empty($role)) {
        echo json_encode(['success' => false, 'message' => 'Role is required.']);
        exit;
    }

    $stmt = $conn->prepare("UPDATE signatories SET name=?, position=?, department=? WHERE role=?");
    $stmt->bind_param("ssss", $name, $position, $department, $role);
    if ($stmt->execute()) {
        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'message' => $stmt->error]);
    }
    $stmt->close();
    exit;
}

echo json_encode(['success' => false, 'message' => 'Invalid action.']);
$conn->close();
?>