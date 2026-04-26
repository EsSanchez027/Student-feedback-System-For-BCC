<?php
require_once 'db_connect.php';
header('Content-Type: application/json');

session_start();
if (!isset($_SESSION['user_type']) || $_SESSION['user_type'] !== 'admin') {
    echo json_encode(['success' => false, 'message' => 'Unauthorized']); exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';

if ($action === 'get_all') {
    $result = $conn->query("SELECT * FROM evaluation_criteria ORDER BY sort_order ASC");
    $data = [];
    while ($row = $result->fetch_assoc()) $data[] = $row;
    echo json_encode(['success' => true, 'data' => $data]);

} elseif ($action === 'add') {
    $input    = json_decode(file_get_contents('php://input'), true);
    $category = trim($input['category'] ?? '');
    $criterion = trim($input['criterion'] ?? '');
    $sort_order = (int)($input['sort_order'] ?? 0);

    if (empty($category) || empty($criterion)) {
        echo json_encode(['success' => false, 'message' => 'Missing fields']); exit;
    }

    $stmt = $conn->prepare("INSERT INTO evaluation_criteria (category, criterion, sort_order) VALUES (?, ?, ?)");
    $stmt->bind_param("ssi", $category, $criterion, $sort_order);
    echo $stmt->execute()
        ? json_encode(['success' => true, 'id' => $conn->insert_id])
        : json_encode(['success' => false, 'message' => $stmt->error]);
    $stmt->close();

} elseif ($action === 'toggle') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id    = (int)($input['id'] ?? 0);
    $stmt  = $conn->prepare("UPDATE evaluation_criteria SET is_active = NOT is_active WHERE id = ?");
    $stmt->bind_param("i", $id);
    echo $stmt->execute()
        ? json_encode(['success' => true])
        : json_encode(['success' => false, 'message' => $stmt->error]);
    $stmt->close();

    } elseif ($action === 'update') {
    $input      = json_decode(file_get_contents('php://input'), true);
    $id         = (int)($input['id'] ?? 0);
    $category   = trim($input['category']  ?? '');
    $criterion  = trim($input['criterion'] ?? '');
    $sort_order = (int)($input['sort_order'] ?? 0);
    if (empty($category) || empty($criterion)) {
        echo json_encode(['success' => false, 'message' => 'Missing fields']); exit;
    }
    $stmt = $conn->prepare("UPDATE evaluation_criteria SET category = ?, criterion = ?, sort_order = ? WHERE id = ?");
    $stmt->bind_param("ssii", $category, $criterion, $sort_order, $id);
    echo $stmt->execute()
        ? json_encode(['success' => true])
        : json_encode(['success' => false, 'message' => $stmt->error]);
    $stmt->close();

} elseif ($action === 'delete') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id    = (int)($input['id'] ?? 0);
    $stmt  = $conn->prepare("DELETE FROM evaluation_criteria WHERE id = ?");
    $stmt->bind_param("i", $id);
    echo $stmt->execute()
        ? json_encode(['success' => true])
        : json_encode(['success' => false, 'message' => $stmt->error]);
    $stmt->close();
}

$conn->close();
?>