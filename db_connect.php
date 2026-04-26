<?php
$host = "localhost"; //localhost--sql213.infinityfree.com
$user = "root"; //root--if0_41404968
$pass = ""; //,--inspectArchive7
$db = "bccstudents"; //bccstudents--if0_41404968_bccstudents

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    die(json_encode(["success" => false, "message" => "Database connection failed."]));
}
?>
