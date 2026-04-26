<?php
error_reporting(0);
ini_set('display_errors', 0);
require_once 'db_connect.php';
header('Content-Type: application/json');

$filterSemester   = trim($_GET['semester']    ?? '');
$filterSchoolYear = trim($_GET['school_year'] ?? '');

$settingResult = $conn->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('current_semester', 'current_school_year')");
$settings = [];
while ($row = $settingResult->fetch_assoc()) {
    $settings[$row['setting_key']] = $row['setting_value'];
}

$currentSemester   = $settings['current_semester']   ?? '1st Semester';
$currentSchoolYear = $settings['current_school_year'] ?? '2025-2026';

$useSemester   = !empty($filterSemester)   ? $filterSemester   : $currentSemester;
$useSchoolYear = !empty($filterSchoolYear) ? $filterSchoolYear : $currentSchoolYear;

$semEsc = $conn->real_escape_string($useSemester);
$syEsc  = $conn->real_escape_string($useSchoolYear);

// Main stats query
$currentResult = $conn->query("
    SELECT 
        subject,
        IFNULL(ROUND(AVG(CASE WHEN rating > 0 THEN rating END), 2), 0) as avg_rating,
        COUNT(DISTINCT username) as total_responses,
        COUNT(DISTINCT CASE WHEN source = 'evaluation' THEN username END) as rated_count
    FROM (
        SELECT subject, username, rating, semester, school_year, 'evaluation' as source
        FROM evaluation_feedbacks

        UNION ALL

        SELECT subject, username, NULL as rating, semester, school_year, 'survey' as source
        FROM survey_responses

        UNION ALL

        SELECT subject, username, NULL as rating, semester, school_year, 'suggestion' as source
        FROM suggestions

        UNION ALL
        SELECT subject, username, NULL as rating, semester, school_year, 'poll' as source
        FROM poll_responses

    ) AS combined
    WHERE semester = '$semEsc'
    AND school_year = '$syEsc'
    GROUP BY subject
    ORDER BY avg_rating DESC
");

// Evaluation details
$evalResult = $conn->query("
    SELECT username, 
           ROUND(AVG(rating), 2) as avg_rating,
           comment,
           created_at
    FROM evaluation_feedbacks
    WHERE semester = '$semEsc' AND school_year = '$syEsc'
    AND rating > 0
    GROUP BY username, comment, created_at
    ORDER BY created_at DESC
");
$evalBySubject = [];
while ($row = $evalResult->fetch_assoc()) {
    $evalBySubject[$row['username']][] = $row;
}

// Actually fetch per subject for evaluation
$evalPerSubject = $conn->query("
    SELECT subject, username,
           ROUND(AVG(rating), 2) as avg_rating,
           comment, created_at
    FROM evaluation_feedbacks
    WHERE semester = '$semEsc' AND school_year = '$syEsc'
    GROUP BY subject, username, comment, created_at
    ORDER BY subject, created_at DESC
");
$evalData = [];
while ($row = $evalPerSubject->fetch_assoc()) {
    $evalData[$row['subject']][] = $row;
}

// Survey details per subject
$surveyResult = $conn->query("
    SELECT subject, username, created_at,
           q1, q2, q3, q4
    FROM survey_responses
    WHERE semester = '$semEsc' AND school_year = '$syEsc'
    ORDER BY subject, created_at DESC
");
$surveyData = [];
while ($row = $surveyResult->fetch_assoc()) {
    $surveyData[$row['subject']][] = $row;
}

// Poll details per subject
$pollResult = $conn->query("
    SELECT subject, username, created_at,
           p1, p2, p3, p4, p5
    FROM poll_responses
    WHERE semester = '$semEsc' AND school_year = '$syEsc'
    ORDER BY subject, created_at DESC
");
$pollData = [];
while ($row = $pollResult->fetch_assoc()) {
    $pollData[$row['subject']][] = $row;
}

// Suggestion details per subject
$suggResult = $conn->query("
    SELECT subject, username, category, suggestion, created_at
    FROM suggestions
    WHERE semester = '$semEsc' AND school_year = '$syEsc'
    ORDER BY subject, created_at DESC
");
$suggData = [];
while ($row = $suggResult->fetch_assoc()) {
    $suggData[$row['subject']][] = $row;
}

// Previous semester
$prevSemester   = $useSemester === '1st Semester' ? '2nd Semester' : '1st Semester';
$prevSchoolYear = $useSemester === '1st Semester'
    ? (((int)explode('-', $useSchoolYear)[0]) - 1) . '-' . ((int)explode('-', $useSchoolYear)[0])
    : $useSchoolYear;

$prevSemEsc = $conn->real_escape_string($prevSemester);
$prevSyEsc  = $conn->real_escape_string($prevSchoolYear);

$prevResult = $conn->query("
    SELECT subject, ROUND(AVG(rating), 2) as avg_rating
    FROM evaluation_feedbacks
    WHERE rating > 0
    AND semester = '$prevSemEsc'
    AND school_year = '$prevSyEsc'
    GROUP BY subject
");
$prevData = [];
while ($row = $prevResult->fetch_assoc()) {
    $prevData[$row['subject']] = (float)$row['avg_rating'];
}

function getInterpretation($avg) {
    if ($avg >= 4.5) return ['level' => 'Excellent',         'color' => '#054625', 'interpretation' => 'The instructor demonstrates outstanding performance in teaching.', 'recommendation' => 'Continue current practices and consider mentoring others.'];
    if ($avg >= 3.5) return ['level' => 'Very Satisfactory', 'color' => '#1565c0', 'interpretation' => 'The instructor performs very well and meets expectations.',        'recommendation' => 'Maintain performance and enhance teaching strategies.'];
    if ($avg >= 2.5) return ['level' => 'Satisfactory',      'color' => '#e65100', 'interpretation' => 'The instructor meets basic teaching requirements.',                 'recommendation' => 'Improve weak areas and attend training.'];
    if ($avg >= 1.5) return ['level' => 'Needs Improvement', 'color' => '#c62828', 'interpretation' => 'Below expected teaching standards.',                               'recommendation' => 'Immediate intervention and coaching needed.'];
    return              ['level' => 'Poor',                  'color' => '#b71c1c', 'interpretation' => 'Critically low performance.',                                       'recommendation' => 'Urgent administrative action required.'];
}

function getTrend($current, $previous) {
    if ($previous === null) return null;
    $diff = round($current - $previous, 2);
    if ($diff > 0) return ['direction' => 'up',   'diff' => $diff,      'color' => '#2e7d32', 'icon' => '▲'];
    if ($diff < 0) return ['direction' => 'down', 'diff' => abs($diff), 'color' => '#c62828', 'icon' => '▼'];
    return               ['direction' => 'same',  'diff' => 0,          'color' => '#666',    'icon' => '●'];
}

$data = [];
while ($row = $currentResult->fetch_assoc()) {
    $subject = $row['subject'];
    $avg     = (float)$row['avg_rating'];
    $interp  = getInterpretation($avg);
    $prevAvg = $prevData[$subject] ?? null;
    $trend   = getTrend($avg, $prevAvg);

    $data[] = [
        'subject'             => $subject,
        'avg_rating'          => $avg,
        'total_responses'     => (int)$row['total_responses'],
        'rated_count'         => (int)$row['rated_count'],
        'level'               => $interp['level'],
        'color'               => $interp['color'],
        'interpretation'      => $interp['interpretation'],
        'recommendation'      => $interp['recommendation'],
        'prev_avg'            => $prevAvg,
        'trend'               => $trend,
        'current_semester'    => $useSemester,
        'current_school_year' => $useSchoolYear,
        'evaluations'         => $evalData[$subject]   ?? [],
        'surveys'             => $surveyData[$subject] ?? [],
        'polls'               => $pollData[$subject]   ?? [],
        'suggestions'         => $suggData[$subject]   ?? [],
    ];
}

$conn->close();
echo json_encode(['success' => true, 'data' => $data, 'current_semester' => $currentSemester, 'current_school_year' => $currentSchoolYear]);
?>