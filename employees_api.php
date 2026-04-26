<?php
// =============================================================
//  employees_api.php — BCC Feedback System
//  Place this file in your project root (katabi ng index.html)
// =============================================================

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');


$host = 'localhost';
$db   = 'bccstudents';
$user = 'root';
$pass = '';  

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'DB Connection failed: ' . $e->getMessage()]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';


if ($action === 'get_employees') {
    $dept   = $_GET['department'] ?? '';
    $type   = $_GET['emp_type']   ?? '';
    $sql    = "SELECT * FROM employees WHERE is_active = 1";
    $params = [];
    if ($dept) { $sql .= " AND department = ?"; $params[] = $dept; }
    if ($type) { $sql .= " AND emp_type = ?";   $params[] = $type; }
    $sql .= " ORDER BY department, full_name";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    echo json_encode(['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}


if ($action === 'get_employee') {
    $id   = intval($_GET['id'] ?? 0);
    $stmt = $pdo->prepare("SELECT * FROM employees WHERE id = ? AND is_active = 1");
    $stmt->execute([$id]);
    $row  = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        echo json_encode(['success' => true, 'data' => $row]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Employee not found.']);
    }
    exit;
}


if ($action === 'add_employee') {
    $data = json_decode(file_get_contents('php://input'), true);
    $name = trim($data['full_name']   ?? '');
    $cred = trim($data['credentials'] ?? '');
    $pos  = trim($data['position']    ?? '');
    $dept = trim($data['department']  ?? '');
    $type = trim($data['emp_type']    ?? '');

    if (!$name || !$dept || !$type) {
        echo json_encode(['success' => false, 'message' => 'full_name, department, and emp_type are required.']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO employees (full_name, credentials, position, department, emp_type) VALUES (?,?,?,?,?)");
    $stmt->execute([$name, $cred, $pos, $dept, $type]);
    echo json_encode(['success' => true, 'message' => 'Employee added.', 'id' => $pdo->lastInsertId()]);
    exit;
}


if ($action === 'update_employee') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id   = intval($data['id']          ?? 0);
    $name = trim($data['full_name']     ?? '');
    $cred = trim($data['credentials']   ?? '');
    $pos  = trim($data['position']      ?? '');
    $dept = trim($data['department']    ?? '');
    $type = trim($data['emp_type']      ?? '');

    if (!$id || !$name || !$dept || !$type) {
        echo json_encode(['success' => false, 'message' => 'id, full_name, department, and emp_type are required.']);
        exit;
    }

    $stmt = $pdo->prepare("UPDATE employees SET full_name=?, credentials=?, position=?, department=?, emp_type=? WHERE id=?");
    $stmt->execute([$name, $cred, $pos, $dept, $type, $id]);
    echo json_encode(['success' => true, 'message' => 'Employee updated.']);
    exit;
}


if ($action === 'delete_employee') {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'Missing employee ID.']);
        exit;
    }
    $pdo->prepare("UPDATE employees SET is_active = 0 WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true, 'message' => 'Employee removed.']);
    exit;
}


if ($action === 'export_csv') {
    $dept   = $_GET['department'] ?? '';
    $sql    = "SELECT full_name, credentials, position, department, emp_type FROM employees WHERE is_active = 1";
    $params = [];
    if ($dept) { $sql .= " AND department = ?"; $params[] = $dept; }
    $sql .= " ORDER BY department, full_name";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="bcc_employees.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, ['Full Name', 'Credentials', 'Position', 'Department', 'Type']);
    foreach ($rows as $row) fputcsv($out, $row);
    fclose($out);
    exit;
}


echo json_encode(['success' => false, 'message' => 'Unknown action: ' . $action]);
?>