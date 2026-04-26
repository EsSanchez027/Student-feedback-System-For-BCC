<?php
require_once 'db_connect.php';

header('Content-Type: application/json');

session_start();
if (!isset($_SESSION['user_type']) || $_SESSION['user_type'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Access denied.']);
    exit;
}

// FIX: Compute average per SUBMISSION first (group by username+subject+date),
// then average those — so each student submission counts as one, not 9 rows.
$result = $conn->query(
    "SELECT
        COUNT(*)             AS total,
        ROUND(AVG(avg_rating), 1) AS average,
        SUM(avg_rating >= 1 AND avg_rating < 1.5) AS count_1,
        SUM(avg_rating >= 1.5 AND avg_rating < 2.5) AS count_2,
        SUM(avg_rating >= 2.5 AND avg_rating < 3.5) AS count_3,
        SUM(avg_rating >= 3.5 AND avg_rating < 4.5) AS count_4,
        SUM(avg_rating >= 4.5) AS count_5
     FROM (
        SELECT ROUND(AVG(rating), 1) AS avg_rating
        FROM evaluation_feedbacks
        GROUP BY username, subject, DATE(created_at)
     ) AS per_submission"
);

if (!$result) {
    http_response_code(500);
    echo json_encode(['error' => 'Query failed: ' . $conn->error]);
    exit;
}

$row   = $result->fetch_assoc();
$total = (int) $row['total'];

$percentages = [];
for ($i = 1; $i <= 5; $i++) {
    $count           = (int) $row["count_$i"];
    $percentages[$i] = $total > 0 ? round(($count / $total) * 100, 1) : 0;
}

echo json_encode([
    'total'       => $total,
    'average'     => $total > 0 ? (float) $row['average'] : 0,
    'percentages' => $percentages
]);

$conn->close();
?>