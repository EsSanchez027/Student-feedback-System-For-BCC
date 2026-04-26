<?php
require_once 'db_connect.php';

header('Content-Type: application/json');

$course   = trim($_GET['course']   ?? '');
$year     = trim($_GET['year']     ?? '');
$username = trim($_GET['username'] ?? '');

// If course is numeric ID, resolve to instructor full name
if ($course !== '' && is_numeric($course)) {
    $empStmt = $conn->prepare("SELECT full_name, credentials FROM employees WHERE id = ?");
    if ($empStmt) {
        $empStmt->bind_param("i", $course);
        $empStmt->execute();
        $empRow = $empStmt->get_result()->fetch_assoc();
        $empStmt->close();
        if ($empRow) {
            $course = $empRow['full_name'];
            if (!empty($empRow['credentials'])) {
                $course .= ' (' . $empRow['credentials'] . ')';
            }
        }
    }
}

$courseEsc   = $conn->real_escape_string($course);
$yearEsc     = $conn->real_escape_string($year);
$usernameEsc = $conn->real_escape_string($username);

$whereSubject = $courseEsc   !== '' ? "AND subject = '$courseEsc'"        : '';
$whereYear    = $yearEsc     !== '' ? "AND YEAR(created_at) = '$yearEsc'" : '';
$whereUser    = $usernameEsc !== '' ? "AND username = '$usernameEsc'"     : '';

$sql = "
    SELECT username, subject, comments, rating, submitted_at, source
    FROM (

        -- 1) EVALUATION FORM
        SELECT
            username,
            subject,
            MAX(comment)                  AS comments,
            ROUND(AVG(rating), 1)         AS rating,
            MAX(created_at)               AS submitted_at,
            'Evaluation Form'             AS source
        FROM evaluation_feedbacks
        WHERE 1=1 $whereSubject $whereYear $whereUser
        GROUP BY username, subject, DATE(created_at)

        UNION ALL

        -- 2) OPEN-ENDED SURVEY
        SELECT
            username,
            subject,
            CONCAT_WS(' | ', q1, q2, q3, IF(q4 != '' AND q4 IS NOT NULL, q4, NULL)) AS comments,
            NULL                          AS rating,
            created_at                    AS submitted_at,
            'Open-Ended Survey'           AS source
        FROM survey_responses
        WHERE 1=1 $whereSubject $whereYear $whereUser

        UNION ALL

        -- 3) QUICK POLL
        SELECT
            username,
            subject,
            CONCAT_WS(' | ', p1, p2, p3, p4, p5) AS comments,
            NULL                          AS rating,
            created_at                    AS submitted_at,
            'Quick Poll'                  AS source
        FROM poll_responses
        WHERE 1=1 $whereSubject $whereYear $whereUser

        UNION ALL

           -- 4) SUGGESTION BOX
        SELECT
            username,
            subject,
            suggestion                    AS comments,
            NULL                          AS rating,
            created_at                    AS submitted_at,
            'Suggestion Box'              AS source
        FROM suggestions
        WHERE 1=1 $whereSubject $whereYear $whereUser

    ) AS all_feedback
    ORDER BY submitted_at DESC
";

$result = $conn->query($sql);

if (!$result) {
    echo json_encode(['success' => false, 'message' => 'Query failed: ' . $conn->error]);
    exit;
}

$rows = [];
while ($row = $result->fetch_assoc()) {
    $rows[] = $row;
}

$conn->close();

echo json_encode(['success' => true, 'data' => $rows]);
?>