<?php
require_once 'db_connect.php';
error_reporting(0);
ini_set('display_errors', 0);

// ── Filters
$semester      = $conn->real_escape_string($_GET['semester']    ?? '1st Semester');
$school_year   = $conn->real_escape_string($_GET['school_year'] ?? '2025-2026');
$subjectFilter = isset($_GET['subject']) ? $conn->real_escape_string(trim($_GET['subject'])) : '';

// ── Dynamic title / PDF filename 
$filename = !empty($subjectFilter)
    ? preg_replace('/[^a-zA-Z0-9_\-]/', '_', trim($subjectFilter)) . '_report'
    : 'BCC_Feedback_Report';

// ── Logo 
$imagePath = __DIR__ . '/bcclogo.png';
$imageSrc  = file_exists($imagePath)
    ? 'data:image/png;base64,' . base64_encode(file_get_contents($imagePath))
    : '';

// ── Signatories from DB
$sigResult = $conn->query("SELECT role, label, name, position, department FROM signatories ORDER BY id ASC");
$sigs = [];
while ($row = $sigResult->fetch_assoc()) $sigs[$row['role']] = $row;
$sigDefaults = [
    'prepared_by' => ['label' => 'Prepared by',  'name' => '', 'position' => '', 'department' => ''],
    'checked_by'  => ['label' => 'Checked by',   'name' => '', 'position' => '', 'department' => ''],
    'approved_by' => ['label' => 'Approved by',   'name' => '', 'position' => '', 'department' => ''],
];
foreach ($sigDefaults as $role => $def) {
    if (!isset($sigs[$role])) $sigs[$role] = array_merge(['role' => $role], $def);
}

// ── Get subjects 
$whereSubject = !empty($subjectFilter) ? "WHERE subject = '$subjectFilter'" : '';
$instructors  = $conn->query("
    SELECT DISTINCT subject FROM (
        SELECT subject FROM evaluation_feedbacks
        UNION SELECT subject FROM survey_responses
        UNION SELECT subject FROM suggestions
        UNION SELECT subject FROM poll_responses
    ) AS all_subjects
    $whereSubject
    ORDER BY subject ASC
");

// ── Build instructor sections
$sections = '';
while ($inst = $instructors->fetch_assoc()):
    $subject = $conn->real_escape_string($inst['subject']);

    $avgQuery = $conn->query("
        SELECT IFNULL(ROUND(AVG(rating),2),0) AS avg_rating,
               COUNT(DISTINCT username)        AS total_students,
               COUNT(*)                        AS total_criteria_responses
        FROM evaluation_feedbacks
        WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year'
          AND rating IS NOT NULL AND rating > 0
    ");
    $avgData        = $avgQuery->fetch_assoc();
    $avg            = $avgData['avg_rating']              ?? 0;
    $totalStudents  = $avgData['total_students']           ?? 0;
    $totalResponses = $avgData['total_criteria_responses'] ?? 0;

    $surveyCount = $conn->query("SELECT COUNT(*) AS c FROM survey_responses WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year'")->fetch_assoc()['c'] ?? 0;
    $pollCount   = $conn->query("SELECT COUNT(*) AS c FROM poll_responses   WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year'")->fetch_assoc()['c'] ?? 0;
    $suggCount   = $conn->query("SELECT COUNT(*) AS c FROM suggestions      WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year'")->fetch_assoc()['c'] ?? 0;

    if      ($avg >= 4.5) { $interp = 'Excellent';         $color = '#1b5e20'; $reco = 'Continue current teaching practices. Consider mentoring other faculty members. Commendation is highly recommended.'; }
    elseif  ($avg >= 3.5) { $interp = 'Very Satisfactory'; $color = '#1565c0'; $reco = 'Maintain current performance level. Consider attending advanced training or seminars to further enhance teaching strategies.'; }
    elseif  ($avg >= 2.5) { $interp = 'Satisfactory';      $color = '#e65100'; $reco = 'Identify specific areas needing improvement based on student feedback. Attend relevant training programs.'; }
    elseif  ($avg >= 1.5) { $interp = 'Needs Improvement'; $color = '#b71c1c'; $reco = 'Immediate intervention is needed. A formal performance improvement plan should be created. Regular monitoring and coaching sessions are strongly advised.'; }
    else                  { $interp = 'Poor';               $color = '#4a148c'; $reco = 'Urgent administrative action is required. A comprehensive performance review must be conducted immediately.'; }

    // Feedback details
    $evalComments = [];
    $r1 = $conn->query("SELECT DISTINCT comment FROM evaluation_feedbacks WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year' AND comment != '' AND comment IS NOT NULL");
    while ($r = $r1->fetch_assoc()) $evalComments[] = htmlspecialchars($r['comment']);

    $surveyAnswers = [];
    $r2 = $conn->query("SELECT q1,q2,q3,q4 FROM survey_responses WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year'");
    while ($r = $r2->fetch_assoc()) {
        $parts = array_filter([$r['q1'],$r['q2'],$r['q3'],$r['q4']]);
        if (!empty($parts)) $surveyAnswers[] = implode(' | ', array_map('htmlspecialchars', $parts));
    }

    $pollAnswers = [];
    $r4 = $conn->query("SELECT p1,p2,p3,p4,p5 FROM poll_responses WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year'");
    while ($r = $r4->fetch_assoc()) {
        $parts = array_filter([$r['p1'],$r['p2'],$r['p3'],$r['p4'],$r['p5']]);
        if (!empty($parts)) $pollAnswers[] = implode(' | ', array_map('htmlspecialchars', $parts));
    }

    $suggestions = [];
    $r3 = $conn->query("SELECT suggestion FROM suggestions WHERE subject='$subject' AND semester='$semester' AND school_year='$school_year' AND suggestion != ''");
    while ($r = $r3->fetch_assoc()) $suggestions[] = htmlspecialchars($r['suggestion']);

    $subjectName = htmlspecialchars($inst['subject']);

    $details = '';
    if (!empty($evalComments)) {
        $details .= '<h4> Evaluation Comments:</h4><ul>';
        foreach ($evalComments as $c) $details .= "<li>$c</li>";
        $details .= '</ul>';
    }
    if (!empty($surveyAnswers)) {
        $details .= '<h4> Open-ended Survey Responses:</h4><ul>';
        foreach ($surveyAnswers as $s) $details .= "<li>$s</li>";
        $details .= '</ul>';
    }
    if (!empty($pollAnswers)) {
        $details .= '<h4> Quick Poll Responses:</h4><ul>';
        foreach ($pollAnswers as $p) $details .= "<li>$p</li>";
        $details .= '</ul>';
    }
    if (!empty($suggestions)) {
        $details .= '<h4> Suggestions:</h4><ul>';
        foreach ($suggestions as $s) $details .= "<li>$s</li>";
        $details .= '</ul>';
    }
    if (empty($evalComments) && empty($surveyAnswers) && empty($pollAnswers) && empty($suggestions)) {
        $details .= '<p><em>No feedback comments available.</em></p>';
    }

    $sections .= "
    <div class='instructor-section'>
        <h3 class='subject-title'>$subjectName</h3>
        <table class='summary-table'>
            <thead>
                <tr>
                    <th>Average Rating</th><th>Interpretation</th><th>Students Evaluated</th>
                    <th>Eval Responses</th><th>Survey</th><th>Poll</th><th>Suggestions</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><strong>$avg ★</strong></td>
                    <td><span class='badge' style='background:$color;'>$interp</span></td>
                    <td>$totalStudents</td><td>$totalResponses</td>
                    <td>$surveyCount</td><td>$pollCount</td><td>$suggCount</td>
                </tr>
            </tbody>
        </table>
        <table class='interp-table'>
            <tr>
                <td><strong>Interpretation:</strong><br>
                    The instructor received an average rating of <strong>$avg</strong>,
                    classified as <strong>$interp</strong>.
                </td>
                <td><strong>Recommendation:</strong><br>$reco</td>
            </tr>
        </table>
        $details
        <hr class='thin-divider'>
    </div>";
endwhile;

// ── Signatories HTML 
$sigHtml = '<table class="sig-table"><tr>';
foreach (['prepared_by','checked_by','approved_by'] as $role) {
    $s      = $sigs[$role];
    $label  = htmlspecialchars($s['label']);
    $name   = htmlspecialchars($s['name']       ?: '');
    $pos    = htmlspecialchars($s['position']   ?: '');
    $dept   = htmlspecialchars($s['department'] ?: '');
    $sigHtml .= "
    <td>
        <p class='sig-role-label'>$label:</p>
        <div class='sig-line-block'>
            <p class='sig-name'>$name</p>
            <p class='sig-pos'>$pos</p>
            <p class='sig-dept'>$dept</p>
        </div>
    </td>";
}
$sigHtml .= '</tr></table>';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title><?= htmlspecialchars($filename) ?></title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Times New Roman', serif; font-size: 13px; color: #111; background: #d0d0d0; }

  /* ── Print bar (hidden when printing) ── */
  #print-bar {
    position: fixed; top: 0; left: 0; right: 0; z-index: 999;
    background: #1a237e; color: #fff;
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 28px; box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  }
  #print-bar span { font-size: 14px; font-weight: 600; letter-spacing: 0.3px; }
  #print-bar button {
    background: #fff; color: #1a237e; border: none;
    padding: 8px 24px; border-radius: 6px; cursor: pointer;
    font-size: 14px; font-weight: 700; transition: background 0.2s;
  }
  #print-bar button:hover { background: #e8eaf6; }

  /* ── Paper page ── */
  .page {
    background: #fff; width: 210mm; min-height: 297mm;
    margin: 72px auto 40px; padding: 16mm 16mm 18mm 16mm;
    box-shadow: 0 4px 28px rgba(0,0,0,0.2);
  }

  /* ── Letterhead ── */
  .letterhead    { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
  .letterhead td { border: none; vertical-align: middle; }
  .school-name   { font-size: 18px; font-weight: bold; text-align: center; }
  .school-sub    { font-size: 11px; text-align: center; color: #444; margin: 2px 0; }
  .report-title  { font-size: 13px; font-weight: bold; text-align: center; margin-top: 6px; }
  .divider       { border: none; border-top: 2.5px solid #000; margin: 6px 0; }
  .thin-divider  { border: none; border-top: 1px solid #ddd; margin: 16px 0; }

  /* ── Instructor section ── */
  .instructor-section { margin-top: 20px; }
  .subject-title {
    font-size: 14px; font-weight: bold; color: #1a237e;
    border-bottom: 2px solid #1a237e; padding-bottom: 3px; margin-bottom: 8px;
  }

  /* ── Tables ── */
  .summary-table, .interp-table { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 11px; }
  .summary-table th { background: #1a237e; color: #fff; padding: 5px 6px; text-align: center; border: 1px solid #1a237e; }
  .summary-table td { border: 1px solid #aaa; padding: 5px 6px; text-align: center; }
  .interp-table  td { border: 1px solid #aaa; padding: 7px 10px; vertical-align: top; width: 50%; font-size: 11px; }
  .badge { display: inline-block; padding: 2px 10px; border-radius: 12px; color: #fff; font-weight: bold; font-size: 10px; }

  h4 { font-size: 12px; margin: 10px 0 4px 0; color: #333; }
  ul { padding-left: 18px; margin-bottom: 4px; }
  li { font-size: 11px; margin-bottom: 3px; }
  p  { font-size: 11px; }

  /* ── Signatories ── */
  .sig-table    { width: 100%; border-collapse: collapse; margin-top: 56px; }
  .sig-table td { border: none; text-align: center; padding: 0 8px; vertical-align: bottom; width: 25%; }
  .sig-role-label  { font-size: 10px; color: #555; text-align: left; margin-bottom: 32px; }
  .sig-line-block  { border-top: 1px solid #000; padding-top: 5px; margin-top: 36px; }
  .sig-name { font-weight: bold; font-size: 11px; margin-top: 4px; }
  .sig-pos  { font-size: 10px; color: #444; }
  .sig-dept { font-size: 10px; color: #666; font-style: italic; }

  /* ── Print overrides ── */
  @media print {
    body        { background: #fff; }
    #print-bar  { display: none !important; }
    .page       { width: 100%; margin: 0; padding: 10mm 14mm; box-shadow: none; }
    .instructor-section { page-break-inside: avoid; }
    @page       { size: A4; margin: 12mm 14mm; }
  }
</style>
</head>
<body>

<div id="print-bar">
  <span>BCC Feedback Report &mdash; <?= htmlspecialchars($semester) ?> &nbsp;|&nbsp; SY <?= htmlspecialchars($school_year) ?></span>
  <button onclick="window.print()"> Save as PDF / Print</button>
</div>

<div class="page">

  <!-- LETTERHEAD -->
  <table class="letterhead">
    <tr>
      <?php if ($imageSrc): ?>
      <td style="width:70px;"><img src="<?= $imageSrc ?>" style="width:62px;height:62px;"></td>
      <?php endif; ?>
      <td>
        <p class="school-name">BINALATONGAN COMMUNITY COLLEGE</p>
        <hr class="divider">
        <p class="school-sub">Brgy. Ilang, San Carlos City, Pangasinan</p>
        <p class="school-sub">Email: bcc.sccp@yahoo.com &nbsp;|&nbsp; Tel: (075) 636-3384</p>
        <p class="report-title">STUDENT FEEDBACK EVALUATION REPORT</p>
        <p class="school-sub"><?= htmlspecialchars($semester) ?> &nbsp;|&nbsp; School Year <?= htmlspecialchars($school_year) ?></p>
        <p class="school-sub">Date Generated: <?= date('F d, Y') ?></p>
      </td>
      <?php if ($imageSrc): ?>
      <td style="width:70px;text-align:right;"><img src="<?= $imageSrc ?>" style="width:62px;height:62px;"></td>
      <?php endif; ?>
    </tr>
  </table>
  <hr class="divider">

  <!-- INSTRUCTOR SECTIONS -->
  <?= $sections ?>

  <!-- SIGNATORIES -->
  <?= $sigHtml ?>

</div>

</body>
</html>
<?php $conn->close(); ?>