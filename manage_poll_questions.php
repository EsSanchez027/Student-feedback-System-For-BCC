<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_type']) || $_SESSION['user_type'] !== 'admin') {
    echo json_encode(['success' => false, 'message' => 'Unauthorized']); exit;
}

$action = $_GET['action'] ?? '';

if ($action === 'get_all') {
    $result = $conn->query("SELECT * FROM poll_questions ORDER BY sort_order ASC");
    $data = [];
    while ($row = $result->fetch_assoc()) $data[] = $row;
    echo json_encode(['success' => true, 'data' => $data]);

} elseif ($action === 'add') {
    $input      = json_decode(file_get_contents('php://input'), true);
    $question   = trim($input['question'] ?? '');
    $type       = trim($input['type'] ?? 'agree_disagree');
    $sort_order = (int)($input['sort_order'] ?? 0);

    if (empty($question)) { echo json_encode(['success' => false, 'message' => 'Missing question']); exit; }

    $stmt = $conn->prepare("INSERT INTO poll_questions (question, type, sort_order) VALUES (?, ?, ?)");
    $stmt->bind_param("ssi", $question, $type, $sort_order);
    echo $stmt->execute()
        ? json_encode(['success' => true])
        : json_encode(['success' => false, 'message' => $stmt->error]);
    $stmt->close();

} elseif ($action === 'toggle') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id    = (int)($input['id'] ?? 0);
    $stmt  = $conn->prepare("UPDATE poll_questions SET is_active = NOT is_active WHERE id = ?");
    $stmt->bind_param("i", $id);
    echo $stmt->execute() ? json_encode(['success' => true]) : json_encode(['success' => false]);
    $stmt->close();

    } elseif ($action === 'update') {
    $input      = json_decode(file_get_contents('php://input'), true);
    $id         = (int)($input['id'] ?? 0);
    $question   = trim($input['question'] ?? '');
    $type       = trim($input['type'] ?? 'agree_disagree');
    $sort_order = (int)($input['sort_order'] ?? 0);
    if (empty($question)) { echo json_encode(['success' => false, 'message' => 'Missing question']); exit; }
    $stmt = $conn->prepare("UPDATE poll_questions SET question = ?, type = ?, sort_order = ? WHERE id = ?");
    $stmt->bind_param("ssii", $question, $type, $sort_order, $id);
    echo $stmt->execute()
        ? json_encode(['success' => true])
        : json_encode(['success' => false, 'message' => $stmt->error]);
    $stmt->close();

} elseif ($action === 'delete') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id    = (int)($input['id'] ?? 0);
    $stmt  = $conn->prepare("DELETE FROM poll_questions WHERE id = ?");
    $stmt->bind_param("i", $id);
    echo $stmt->execute() ? json_encode(['success' => true]) : json_encode(['success' => false]);
    $stmt->close();
}

$conn->close();
?>