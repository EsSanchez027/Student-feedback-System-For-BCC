<?php
require_once 'db_connect.php';
header('Content-Type: application/json');

$result = $conn->query("
    SELECT * FROM evaluation_criteria 
    WHERE is_active = 1 
    ORDER BY sort_order ASC
");

$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = $row;
}

$conn->close();
echo json_encode(['success' => true, 'data' => $data]);
?>