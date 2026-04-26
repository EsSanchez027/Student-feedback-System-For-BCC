<?php
require_once 'db_connect.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? $_POST['action'] ?? '';

if ($action === 'get') {
    $result = $conn->query("
        SELECT setting_key, setting_value 
        FROM settings 
        WHERE setting_key IN ('current_semester', 'current_school_year')
    ");
    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[$row['setting_key']] = $row['setting_value'];
    }
    echo json_encode(['success' => true, 'data' => $data]);

} elseif ($action === 'save') {
    $input      = json_decode(file_get_contents('php://input'), true);
    $semester   = trim($input['semester']    ?? '');
    $schoolYear = trim($input['school_year'] ?? '');

    if (empty($semester) || empty($schoolYear)) {
        echo json_encode(['success' => false, 'message' => 'Missing fields']); exit;
    }

    $stmt1 = $conn->prepare("INSERT INTO settings (setting_key, setting_value) VALUES ('current_semester', ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt1->bind_param("ss", $semester, $semester);
    $stmt1->execute();
    $stmt1->close();

    $stmt2 = $conn->prepare("INSERT INTO settings (setting_key, setting_value) VALUES ('current_school_year', ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    $stmt2->bind_param("ss", $schoolYear, $schoolYear);
    $stmt2->execute();
    $stmt2->close();

    echo json_encode(['success' => true]);
}

$conn->close();
?>